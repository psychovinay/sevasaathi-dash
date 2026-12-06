"""POST/GET/PATCH /api/auth/* — session login, registration, profile edits, avatar upload.
Mirrors backend/src/controllers/auth.controller.js + backend/src/controllers/avatar.controller.js.
"""
from __future__ import annotations

import time
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, Request, Response, UploadFile

from lib.auth import end_session, get_current_user, get_optional_user, require_db, start_session
from lib.db import db
from lib.errors import AppError
from lib.google_service import fetch_google_identity
from lib.geo import geocode_address
from lib.guards import assert_category, assert_email_free, assert_phone_free
from lib.security import hash_password, verify_password
from lib.serializers import serialize_user, serialize_worker_profile
from lib.storage_service import is_storage_configured, put_object
from models.auth_models import (
    ChangePasswordInput,
    GoogleSessionInput,
    LoginInput,
    RegisterCustomerInput,
    RegisterProxyInput,
    RegisterWorkerInput,
    UpdateMeInput,
)

router = APIRouter(dependencies=[Depends(require_db)], tags=["auth"])

AVATAR_MIME_EXT = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}
AVATAR_MAX_BYTES = 3 * 1024 * 1024


async def me_payload(user: dict) -> dict:
    worker_profile = None
    if user["role"] == "worker":
        profile = await db.workerprofiles.find_one({"user": user["_id"]})
        worker_profile = serialize_worker_profile(profile) if profile else None
    return {"user": serialize_user(user), "workerProfile": worker_profile}


@router.post("/register/customer", status_code=201)
async def register_customer(payload: RegisterCustomerInput, request: Request, response: Response):
    await assert_email_free(payload.email)
    now = datetime.utcnow()
    coords = None
    if payload.latitude is not None and payload.longitude is not None:
        coords = (payload.latitude, payload.longitude)
    else:
        coords = geocode_address(area=payload.area)

    user_doc = {
        "name": payload.name,
        "email": payload.email,
        "phone": payload.phone or "",
        "passwordHash": hash_password(payload.password),
        "role": "customer",
        "authProviders": ["password"],
        "picture": "",
        "avatarPath": None,
        "location": {
            "area": payload.area or "",
            "latitude": coords[0] if coords else None,
            "longitude": coords[1] if coords else None,
        },
        "isActive": True,
        "lastLoginAt": now,
        "createdAt": now,
        "updatedAt": now,
    }
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    await start_session(response, request, user_doc["_id"])
    return {"success": True, "data": await me_payload(user_doc)}


@router.post("/register/proxy", status_code=201)
async def register_proxy(payload: RegisterProxyInput, request: Request, response: Response):
    await assert_email_free(payload.email)
    now = datetime.utcnow()
    coords = None
    if payload.latitude is not None and payload.longitude is not None:
        coords = (payload.latitude, payload.longitude)
    else:
        coords = geocode_address(area=payload.area)

    user_doc = {
        "name": payload.name,
        "email": payload.email,
        "phone": payload.phone,
        "passwordHash": hash_password(payload.password),
        "role": "proxy",
        "authProviders": ["password"],
        "relationship": payload.relationship,
        "organization": payload.organization or "",
        "picture": "",
        "avatarPath": None,
        "location": {
            "area": payload.area or "",
            "latitude": coords[0] if coords else None,
            "longitude": coords[1] if coords else None,
        },
        "isActive": True,
        "lastLoginAt": now,
        "createdAt": now,
        "updatedAt": now,
    }
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    await start_session(response, request, user_doc["_id"])
    return {"success": True, "data": await me_payload(user_doc)}


@router.post("/register/worker", status_code=201)
async def register_worker(payload: RegisterWorkerInput, request: Request, response: Response):
    await assert_email_free(payload.email)
    await assert_phone_free(payload.phone)
    await assert_category(payload.serviceCategory)
    now = datetime.utcnow()
    coords = None
    if payload.location.latitude is not None and payload.location.longitude is not None:
        coords = (payload.location.latitude, payload.location.longitude)
    else:
        coords = geocode_address(area=payload.location.area, city=payload.location.city, pincode=payload.location.pincode)

    loc_dict = payload.location.model_dump()
    loc_dict["latitude"] = coords[0] if coords else None
    loc_dict["longitude"] = coords[1] if coords else None

    user_doc = {
        "name": payload.name,
        "email": payload.email,
        "phone": payload.phone,
        "passwordHash": hash_password(payload.password),
        "role": "worker",
        "authProviders": ["password"],
        "picture": "",
        "avatarPath": None,
        "location": loc_dict,
        "isActive": True,
        "lastLoginAt": now,
        "createdAt": now,
        "updatedAt": now,
    }
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    try:
        await db.workerprofiles.insert_one(
            {
                "user": user_doc["_id"],
                "channel": "smartphone",
                "fullName": payload.name,
                "phone": payload.phone,
                "skills": payload.skills,
                "serviceCategory": payload.serviceCategory,
                "experienceYears": payload.experienceYears,
                "location": loc_dict,
                "preferredLanguage": payload.preferredLanguage,
                "availability": payload.availability.model_dump(),
                "ivrEnabled": False,
                "isOnline": True,
                "verificationStatus": "pending",
                "activationStatus": "inactive",
                "registeredBy": "self",
                "registeredByAdmin": None,
                "verifiedAt": None,
                "createdAt": now,
                "updatedAt": now,
            }
        )
    except Exception:
        # Roll back the account just created a moment ago (same single-document scope).
        await db.users.delete_one({"_id": user_doc["_id"]})
        raise
    await start_session(response, request, user_doc["_id"])
    return {"success": True, "data": await me_payload(user_doc)}


async def _password_login(payload: LoginInput, request: Request, response: Response, allowed_roles: list[str], wrong_portal_message: str):
    user = await db.users.find_one({"email": payload.email})
    ok = verify_password(payload.password, user.get("passwordHash") if user else None)
    if not user or not user.get("passwordHash") or not ok:
        raise AppError("Incorrect email or password", 401)
    if user["role"] not in allowed_roles:
        raise AppError(wrong_portal_message, 403)
    if not user.get("isActive", True):
        raise AppError("This account has been deactivated. Contact SevaSaathi support.", 403)
    now = datetime.utcnow()
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"lastLoginAt": now, "updatedAt": now}})
    user["lastLoginAt"] = now
    await start_session(response, request, user["_id"])
    return {"success": True, "data": await me_payload(user)}


@router.post("/login")
async def login(payload: LoginInput, request: Request, response: Response):
    return await _password_login(payload, request, response, ["customer", "worker", "proxy"], "Admins must sign in on the admin login page")


@router.post("/admin/login")
async def admin_login(payload: LoginInput, request: Request, response: Response):
    return await _password_login(payload, request, response, ["admin"], "This login is for SevaSaathi administrators only")


@router.post("/google")
async def google_session(payload: GoogleSessionInput, request: Request, response: Response):
    identity = await fetch_google_identity(payload.session_id)
    user = await db.users.find_one({"email": identity["email"]})
    now = datetime.utcnow()
    if user:
        if user["role"] == "admin":
            raise AppError("Admins must sign in on the admin login page", 403)
        if not user.get("isActive", True):
            raise AppError("This account has been deactivated. Contact SevaSaathi support.", 403)
        update = {"lastLoginAt": now, "updatedAt": now}
        providers = user.get("authProviders", [])
        if "google" not in providers:
            update["authProviders"] = providers + ["google"]
        if not user.get("picture"):
            update["picture"] = identity["picture"]
        await db.users.update_one({"_id": user["_id"]}, {"$set": update})
        user.update(update)
    else:
        user = {
            "name": identity["name"],
            "email": identity["email"],
            "phone": "",
            "passwordHash": None,
            "role": payload.role,
            "authProviders": ["google"],
            "picture": identity["picture"],
            "avatarPath": None,
            "location": {"area": ""},
            "isActive": True,
            "lastLoginAt": now,
            "createdAt": now,
            "updatedAt": now,
        }
        result = await db.users.insert_one(user)
        user["_id"] = result.inserted_id
    await start_session(response, request, user["_id"])
    return {"success": True, "data": await me_payload(user)}


@router.get("/me")
async def me(user: dict | None = Depends(get_optional_user)):
    return {"success": True, "data": await me_payload(user) if user else None}


@router.patch("/me")
async def update_me(payload: UpdateMeInput, user: dict = Depends(get_current_user)):
    update: dict = {}
    if payload.name is not None:
        update["name"] = payload.name
    if payload.phone is not None:
        update["phone"] = payload.phone
    if payload.area is not None:
        coords = None
        if payload.latitude is not None and payload.longitude is not None:
            coords = (payload.latitude, payload.longitude)
        else:
            coords = geocode_address(area=payload.area)
        update["location"] = {
            "area": payload.area,
            "latitude": coords[0] if coords else None,
            "longitude": coords[1] if coords else None,
        }
    elif payload.latitude is not None and payload.longitude is not None:
        current_loc = user.get("location") or {}
        update["location"] = {
            **current_loc,
            "latitude": payload.latitude,
            "longitude": payload.longitude,
        }
    if update:
        update["updatedAt"] = datetime.utcnow()
        await db.users.update_one({"_id": user["_id"]}, {"$set": update})
        user.update(update)
    return {"success": True, "data": await me_payload(user)}


@router.patch("/me/password")
async def change_password(payload: ChangePasswordInput, user: dict = Depends(get_current_user)):
    fresh = await db.users.find_one({"_id": user["_id"]})
    if not fresh.get("passwordHash"):
        raise AppError("This account signs in with Google and has no password to change", 400)
    if not verify_password(payload.currentPassword, fresh["passwordHash"]):
        raise AppError("Current password is incorrect", 401)
    providers = fresh.get("authProviders", [])
    update = {"passwordHash": hash_password(payload.newPassword), "updatedAt": datetime.utcnow()}
    if "password" not in providers:
        update["authProviders"] = providers + ["password"]
    await db.users.update_one({"_id": user["_id"]}, {"$set": update})
    return {"success": True, "data": {"ok": True}}


@router.post("/me/avatar")
async def upload_avatar(avatar: UploadFile = File(...), user: dict = Depends(get_current_user)):
    if avatar.content_type not in AVATAR_MIME_EXT:
        raise AppError("Only JPEG, PNG or WEBP images are allowed", 422)
    data = await avatar.read()
    if len(data) > AVATAR_MAX_BYTES:
        raise AppError("Image must be under 3MB", 422)
    if not is_storage_configured():
        raise AppError("Photo uploads aren't available right now — object storage isn't configured.", 503)
    ext = AVATAR_MIME_EXT[avatar.content_type]
    path = f"avatars/{user['_id']}/{uuid.uuid4()}.{ext}"
    result = await put_object(path, data, avatar.content_type)
    if result.get("skipped"):
        raise AppError("Photo uploads aren't available right now — object storage isn't configured.", 503)
    picture = f"/api/users/{user['_id']}/avatar?v={int(time.time() * 1000)}"
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"avatarPath": result["path"], "picture": picture, "updatedAt": datetime.utcnow()}})
    return {"success": True, "data": {"picture": picture}}


@router.post("/logout")
async def logout(request: Request, response: Response):
    await end_session(request, response)
    return {"success": True, "data": {"loggedOut": True}}
