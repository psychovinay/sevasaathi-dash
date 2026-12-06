"""/api/admin/* — admin-assisted worker registration, verification, reports. Every route
here requires an admin session. Mirrors backend/src/controllers/admin.controller.js.
"""
from __future__ import annotations

import re
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from pydantic import ValidationError

from lib.auth import get_current_user, require_db, require_role
from lib.booking_service import build_customer_map, build_worker_map, serialize_booking
from lib.db import db
from lib.errors import AppError
from lib.geo import calculate_haversine_distance, geocode_address
from lib.guards import assert_activation_allowed, assert_category, assert_phone_free
from lib.security import hash_password
from lib.serialize import is_oid, to_oid
from lib.serializers import serialize_call_log, serialize_user, serialize_worker_profile
from models.admin_models import AdminCreateWorkerBasicPhone, AdminCreateWorkerSmartphone, CustomerStatusInput, ProxyApprovalInput, WorkerStatusInput
from models.constants import ACTIVATION, BOOKING_STATUSES, CHANNELS, VERIFICATION

router = APIRouter(dependencies=[Depends(require_db), Depends(require_role("admin"))], tags=["admin"])


def _escape(s: str) -> str:
    return re.escape(s)


def _page_limit(page: int, limit: int) -> tuple[int, int]:
    return max(1, page), min(100, max(1, limit))


@router.get("/overview")
async def overview():
    total = await db.workerprofiles.count_documents({})
    smartphone = await db.workerprofiles.count_documents({"channel": "smartphone"})
    basic_phone = await db.workerprofiles.count_documents({"channel": "basic_phone"})
    pending = await db.workerprofiles.count_documents({"verificationStatus": "pending"})
    active = await db.workerprofiles.count_documents({"activationStatus": "active"})
    customers = await db.users.count_documents({"role": "customer"})
    active_customers = await db.users.count_documents({"role": "customer", "isActive": True})
    recent = await db.workerprofiles.find().sort("createdAt", -1).limit(5).to_list(length=5)
    return {
        "success": True,
        "data": {
            "workers": {"total": total, "smartphone": smartphone, "basicPhone": basic_phone, "pendingVerification": pending, "active": active},
            "customers": {"total": customers, "active": active_customers},
            "recentWorkers": [serialize_worker_profile(w) for w in recent],
        },
    }


@router.get("/workers")
async def list_workers(search: str = "", channel: str | None = None, verification: str | None = None, activation: str | None = None, page: int = 1, limit: int = 20):
    page, limit = _page_limit(page, limit)
    filter_: dict = {}
    if channel in CHANNELS:
        filter_["channel"] = channel
    if verification in VERIFICATION:
        filter_["verificationStatus"] = verification
    if activation in ACTIVATION:
        filter_["activationStatus"] = activation
    if search:
        rx = {"$regex": _escape(search), "$options": "i"}
        filter_["$or"] = [{"fullName": rx}, {"phone": rx}, {"location.area": rx}, {"skills": rx}]
    total = await db.workerprofiles.count_documents(filter_)
    items = await db.workerprofiles.find(filter_).sort("createdAt", -1).skip((page - 1) * limit).limit(limit).to_list(length=limit)
    return {"success": True, "data": {"items": [serialize_worker_profile(w) for w in items], "total": total, "page": page, "limit": limit}}


@router.post("/workers", status_code=201)
async def create_worker(payload: dict, admin: dict = Depends(get_current_user)):
    channel = payload.get("channel")
    try:
        if channel == "basic_phone":
            parsed = AdminCreateWorkerBasicPhone(**payload)
        elif channel == "smartphone":
            parsed = AdminCreateWorkerSmartphone(**payload)
        else:
            raise AppError("channel must be 'smartphone' or 'basic_phone'", 422, [{"field": "channel", "message": "Required"}])
    except ValidationError as exc:
        details = [{"field": ".".join(str(p) for p in e["loc"]), "message": e["msg"]} for e in exc.errors()]
        raise AppError(details[0]["message"] if details else "Validation failed", 422, details)

    assert_activation_allowed(parsed.verificationStatus, parsed.activationStatus)
    await assert_phone_free(parsed.phone)
    await assert_category(parsed.serviceCategory)

    coords = None
    loc_data = parsed.location.model_dump()
    if parsed.location.latitude is not None and parsed.location.longitude is not None:
        coords = (parsed.location.latitude, parsed.location.longitude)
    else:
        coords = geocode_address(area=parsed.location.area, city=parsed.location.city, pincode=parsed.location.pincode)
    loc_data["latitude"] = coords[0] if coords else None
    loc_data["longitude"] = coords[1] if coords else None

    now = datetime.utcnow()
    user_id = None
    if channel == "smartphone":
        if await db.users.find_one({"email": parsed.email}):
            raise AppError("An account with this email already exists", 409, [{"field": "email", "message": "Email already registered"}])
        res = await db.users.insert_one(
            {
                "name": parsed.fullName,
                "email": parsed.email,
                "phone": parsed.phone,
                "passwordHash": hash_password(parsed.password),
                "role": "worker",
                "authProviders": ["password"],
                "picture": "",
                "avatarPath": None,
                "location": loc_data,
                "isActive": True,
                "createdAt": now,
                "updatedAt": now,
            }
        )
        user_id = res.inserted_id
    try:
        worker_doc = {
            "user": user_id,
            "channel": channel,
            "fullName": parsed.fullName,
            "phone": parsed.phone,
            "skills": parsed.skills,
            "serviceCategory": parsed.serviceCategory,
            "experienceYears": parsed.experienceYears,
            "location": loc_data,
            "preferredLanguage": parsed.preferredLanguage,
            "availability": parsed.availability.model_dump(),
            "ivrEnabled": channel == "basic_phone",
            "isOnline": True,
            "verificationStatus": parsed.verificationStatus,
            "activationStatus": parsed.activationStatus,
            "verifiedAt": now if parsed.verificationStatus == "verified" else None,
            "registeredBy": "admin",
            "registeredByAdmin": admin["_id"],
            "createdAt": now,
            "updatedAt": now,
        }
        res2 = await db.workerprofiles.insert_one(worker_doc)
        worker_doc["_id"] = res2.inserted_id
    except Exception:
        if user_id:
            # Roll back the paired account just created in this same request.
            await db.users.delete_one({"_id": user_id})
        raise
    return {"success": True, "data": serialize_worker_profile(worker_doc)}


@router.get("/workers/{worker_id}")
async def get_worker(worker_id: str):
    if not is_oid(worker_id):
        raise AppError("Not found", 404)
    worker = await db.workerprofiles.find_one({"_id": to_oid(worker_id)})
    if not worker:
        raise AppError("Worker not found", 404)
    account = await db.users.find_one({"_id": worker["user"]}) if worker.get("user") else None
    return {"success": True, "data": {"worker": serialize_worker_profile(worker), "account": serialize_user(account) if account else None}}


@router.patch("/workers/{worker_id}/status")
async def update_worker_status(worker_id: str, payload: WorkerStatusInput):
    if not is_oid(worker_id):
        raise AppError("Not found", 404)
    if payload.verificationStatus is None and payload.activationStatus is None:
        raise AppError("Nothing to update", 422, [{"field": "verificationStatus", "message": "Nothing to update"}])
    worker = await db.workerprofiles.find_one({"_id": to_oid(worker_id)})
    if not worker:
        raise AppError("Worker not found", 404)
    verification_status = payload.verificationStatus or worker["verificationStatus"]
    activation_status = payload.activationStatus if payload.activationStatus is not None else worker["activationStatus"]
    if verification_status != "verified" and payload.activationStatus is None:
        activation_status = "inactive"
    assert_activation_allowed(verification_status, activation_status)
    update = {"verificationStatus": verification_status, "activationStatus": activation_status, "updatedAt": datetime.utcnow()}
    if verification_status == "verified" and worker["verificationStatus"] != "verified":
        update["verifiedAt"] = datetime.utcnow()
    await db.workerprofiles.update_one({"_id": worker["_id"]}, {"$set": update})
    worker.update(update)
    return {"success": True, "data": serialize_worker_profile(worker)}


@router.get("/customers")
async def list_customers(search: str = "", status: str | None = None, page: int = 1, limit: int = 20):
    page, limit = _page_limit(page, limit)
    filter_: dict = {"role": "customer"}
    if status == "active":
        filter_["isActive"] = True
    if status == "inactive":
        filter_["isActive"] = False
    if search:
        rx = {"$regex": _escape(search), "$options": "i"}
        filter_["$or"] = [{"name": rx}, {"email": rx}, {"phone": rx}, {"location.area": rx}]
    total = await db.users.count_documents(filter_)
    items = await db.users.find(filter_).sort("createdAt", -1).skip((page - 1) * limit).limit(limit).to_list(length=limit)
    return {"success": True, "data": {"items": [serialize_user(u) for u in items], "total": total, "page": page, "limit": limit}}


@router.patch("/customers/{customer_id}/status")
async def update_customer_status(customer_id: str, payload: CustomerStatusInput):
    if not is_oid(customer_id):
        raise AppError("Not found", 404)
    customer = await db.users.find_one({"_id": to_oid(customer_id), "role": "customer"})
    if not customer:
        raise AppError("Customer not found", 404)
    await db.users.update_one({"_id": customer["_id"]}, {"$set": {"isActive": payload.isActive, "updatedAt": datetime.utcnow()}})
    customer["isActive"] = payload.isActive
    if not payload.isActive:
        # Deactivation revokes only this one customer's own sessions.
        await db.sessions.delete_many({"user": customer["_id"]})
    return {"success": True, "data": serialize_user(customer)}


@router.get("/calls")
async def list_calls(page: int = 1, limit: int = 20):
    page, limit = _page_limit(page, limit)
    total = await db.calllogs.count_documents({})
    items = await db.calllogs.find().sort("createdAt", -1).skip((page - 1) * limit).limit(limit).to_list(length=limit)
    return {"success": True, "data": {"items": [serialize_call_log(c) for c in items], "total": total, "page": page, "limit": limit}}


@router.get("/bookings")
async def list_bookings_admin(status: str | None = None, page: int = 1, limit: int = 20):
    page, limit = _page_limit(page, limit)
    filter_: dict = {}
    if status in BOOKING_STATUSES:
        filter_["status"] = status
    total = await db.bookings.count_documents(filter_)
    items = await db.bookings.find(filter_).sort("createdAt", -1).skip((page - 1) * limit).limit(limit).to_list(length=limit)
    worker_map = await build_worker_map([b["worker"] for b in items])
    customer_map = await build_customer_map([b["customer"] for b in items])
    data = [serialize_booking(b, worker_map=worker_map, customer_map=customer_map) for b in items]
    return {"success": True, "data": {"items": data, "total": total, "page": page, "limit": limit}}


@router.get("/reports")
async def get_reports():
    since = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=13)
    status_agg = await db.bookings.aggregate([{"$group": {"_id": "$status", "count": {"$sum": 1}}}]).to_list(length=None)
    trend_agg = await db.bookings.aggregate(
        [
            {"$match": {"createdAt": {"$gte": since}}},
            {"$group": {"_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$createdAt"}}, "count": {"$sum": 1}}},
        ]
    ).to_list(length=None)
    call_agg = await db.calllogs.aggregate([{"$group": {"_id": "$status", "count": {"$sum": 1}}}]).to_list(length=None)
    top_workers_agg = await db.bookings.aggregate(
        [
            {"$match": {"status": {"$in": ["accepted", "completed"]}}},
            {"$group": {"_id": "$worker", "totalBookings": {"$sum": 1}, "completedCount": {"$sum": {"$cond": [{"$eq": ["$status", "completed"]}, 1, 0]}}}},
            {"$sort": {"completedCount": -1, "totalBookings": -1}},
            {"$limit": 5},
        ]
    ).to_list(length=None)

    bookings_by_status = {s: 0 for s in BOOKING_STATUSES}
    for r in status_agg:
        if r["_id"] in bookings_by_status:
            bookings_by_status[r["_id"]] = r["count"]

    trend_map = {r["_id"]: r["count"] for r in trend_agg}
    bookings_trend = []
    for i in range(14):
        d = since + timedelta(days=i)
        key = d.strftime("%Y-%m-%d")
        bookings_trend.append({"date": key, "count": trend_map.get(key, 0)})

    call_total = sum(r["count"] for r in call_agg)
    call_completed = next((r["count"] for r in call_agg if r["_id"] == "completed"), 0)
    call_failed = sum(r["count"] for r in call_agg if r["_id"] in ("failed", "busy", "no-answer"))
    call_stats = {
        "total": call_total,
        "completed": call_completed,
        "failed": call_failed,
        "successRate": round((call_completed / call_total) * 1000) / 10 if call_total else 0,
    }

    worker_ids = [r["_id"] for r in top_workers_agg if r["_id"]]
    worker_docs = await db.workerprofiles.find({"_id": {"$in": worker_ids}}, {"fullName": 1, "serviceCategory": 1}).to_list(length=None)
    worker_map = {str(w["_id"]): w for w in worker_docs}
    top_workers = [
        {
            "workerId": str(r["_id"]),
            "fullName": worker_map.get(str(r["_id"]), {}).get("fullName", "Unknown"),
            "serviceCategory": worker_map.get(str(r["_id"]), {}).get("serviceCategory", ""),
            "totalBookings": r["totalBookings"],
            "completedCount": r["completedCount"],
        }
        for r in top_workers_agg
    ]
    return {
        "success": True,
        "data": {"bookingsByStatus": bookings_by_status, "bookingsTrend": bookings_trend, "callStats": call_stats, "topWorkers": top_workers},
    }


@router.get("/proxies")
async def list_proxies(status: str | None = None, page: int = 1, limit: int = 20):
    page, limit = _page_limit(page, limit)
    filter_: dict = {}
    if status in ("pending", "approved", "rejected", "revoked"):
        filter_["status"] = status
    total = await db.proxyauthorizations.count_documents(filter_)
    auths = await db.proxyauthorizations.find(filter_).sort("createdAt", -1).skip((page - 1) * limit).limit(limit).to_list(length=limit)

    proxy_user_ids = [a["proxyUser"] for a in auths]
    worker_ids = [a["worker"] for a in auths]

    proxies = await db.users.find({"_id": {"$in": proxy_user_ids}}).to_list(length=None)
    workers = await db.workerprofiles.find({"_id": {"$in": worker_ids}}).to_list(length=None)

    proxy_map = {str(p["_id"]): serialize_user(p) for p in proxies}
    worker_map = {str(w["_id"]): serialize_worker_profile(w) for w in workers}

    data = []
    for a in auths:
        item = {
            "id": str(a["_id"]),
            "status": a.get("status", "pending"),
            "relationship": a.get("relationship", "Representative"),
            "consentGiven": a.get("consentGiven", True),
            "consentMethod": a.get("consentMethod", "verbal_confirmed"),
            "notes": a.get("notes", ""),
            "approvedAt": a.get("approvedAt").isoformat() if a.get("approvedAt") else None,
            "createdAt": a.get("createdAt").isoformat() if a.get("createdAt") else None,
            "proxy": proxy_map.get(str(a["proxyUser"])),
            "worker": worker_map.get(str(a["worker"])),
        }
        data.append(item)

    return {"success": True, "data": {"items": data, "total": total, "page": page, "limit": limit}}


@router.patch("/proxies/{auth_id}/approval")
async def review_proxy_authorization(auth_id: str, payload: ProxyApprovalInput, admin: dict = Depends(get_current_user)):
    if not is_oid(auth_id):
        raise AppError("Authorization not found", 404)
    auth = await db.proxyauthorizations.find_one({"_id": to_oid(auth_id)})
    if not auth:
        raise AppError("Authorization not found", 404)

    now = datetime.utcnow()
    new_status = "approved" if payload.action == "approve" else "rejected"
    update = {
        "status": new_status,
        "reviewedBy": admin["_id"],
        "reviewedAt": now,
        "adminNotes": payload.notes or "",
        "updatedAt": now,
    }
    if new_status == "approved":
        update["approvedAt"] = now
        # Also activate and verify the worker profile if not already
        await db.workerprofiles.update_one(
            {"_id": auth["worker"]},
            {"$set": {"verificationStatus": "verified", "activationStatus": "active", "verifiedAt": now, "updatedAt": now}}
        )
    else:
        # If rejected, mark inactive
        await db.workerprofiles.update_one(
            {"_id": auth["worker"]},
            {"$set": {"activationStatus": "inactive", "updatedAt": now}}
        )

    await db.proxyauthorizations.update_one({"_id": auth["_id"]}, {"$set": update})
    auth.update(update)
    return {
        "success": True,
        "data": {
            "id": str(auth["_id"]),
            "status": auth["status"],
            "relationship": auth.get("relationship", "Representative"),
            "consentGiven": auth.get("consentGiven", True),
            "consentMethod": auth.get("consentMethod", "verbal_confirmed"),
            "reviewedAt": auth["reviewedAt"].isoformat() if auth.get("reviewedAt") else None,
            "approvedAt": auth.get("approvedAt").isoformat() if auth.get("approvedAt") else None,
        },
    }

