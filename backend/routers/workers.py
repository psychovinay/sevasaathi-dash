"""/api/workers/* — public discovery + the signed-in worker's own profile/availability/earnings.
Mirrors backend/src/controllers/worker.controller.js.
"""
from __future__ import annotations

import re
from datetime import datetime

from fastapi import APIRouter, Depends

from lib.auth import require_db, require_role
from lib.booking_service import rating_stats_for
from lib.db import db
from lib.errors import AppError
from lib.guards import assert_category, assert_phone_free
from lib.serialize import iso
from lib.serializers import serialize_worker_profile, serialize_worker_search
from models.auth_models import CompleteWorkerProfileInput, UpdateAvailabilityInput, UpdateWorkerProfileInput

router = APIRouter(dependencies=[Depends(require_db)], tags=["workers"])


@router.get("/search")
async def search_workers(serviceCategory: str | None = None, area: str | None = None):
    filter_: dict = {"verificationStatus": "verified", "activationStatus": "active"}
    if serviceCategory:
        filter_["serviceCategory"] = serviceCategory.strip().lower()
    if area:
        filter_["location.area"] = {"$regex": re.escape(area.strip()), "$options": "i"}
    workers = await db.workerprofiles.find(filter_).sort([("channel", 1), ("experienceYears", -1)]).limit(50).to_list(length=50)
    stats = await rating_stats_for([w["_id"] for w in workers])
    user_ids = [w["user"] for w in workers if w.get("user")]
    picture_map: dict = {}
    if user_ids:
        users = await db.users.find({"_id": {"$in": user_ids}}, {"picture": 1}).to_list(length=None)
        picture_map = {str(u["_id"]): u.get("picture") for u in users}
    return {"success": True, "data": [serialize_worker_search(w, stats, picture_map) for w in workers]}


@router.get("/me/profile")
async def get_my_profile(user: dict = Depends(require_role("worker"))):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)
    return {"success": True, "data": serialize_worker_profile(profile)}


@router.post("/me/profile", status_code=201)
async def complete_my_profile(payload: CompleteWorkerProfileInput, user: dict = Depends(require_role("worker"))):
    if await db.workerprofiles.find_one({"user": user["_id"]}):
        raise AppError("Profile already completed", 409)
    await assert_phone_free(payload.phone)
    await assert_category(payload.serviceCategory)
    now = datetime.utcnow()
    doc = {
        "user": user["_id"],
        "channel": "smartphone",
        "fullName": user["name"],
        "phone": payload.phone,
        "skills": payload.skills,
        "serviceCategory": payload.serviceCategory,
        "experienceYears": payload.experienceYears,
        "location": payload.location.model_dump(),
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
    result = await db.workerprofiles.insert_one(doc)
    doc["_id"] = result.inserted_id
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"phone": payload.phone, "location": {"area": payload.location.area}, "updatedAt": now}})
    return {"success": True, "data": serialize_worker_profile(doc)}


@router.patch("/me/profile")
async def update_my_profile(payload: UpdateWorkerProfileInput, user: dict = Depends(require_role("worker"))):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)
    now = datetime.utcnow()
    update: dict = {}
    if payload.fullName is not None:
        update["fullName"] = payload.fullName
    if payload.skills is not None:
        update["skills"] = payload.skills
    if payload.experienceYears is not None:
        update["experienceYears"] = payload.experienceYears
    if payload.location is not None:
        update["location"] = payload.location.model_dump()
    if payload.preferredLanguage is not None:
        update["preferredLanguage"] = payload.preferredLanguage
    if payload.availability is not None:
        update["availability"] = payload.availability.model_dump()
    if update:
        update["updatedAt"] = now
        await db.workerprofiles.update_one({"_id": profile["_id"]}, {"$set": update})
        profile.update(update)

    user_update: dict = {}
    if payload.fullName is not None:
        user_update["name"] = payload.fullName
    if payload.location is not None:
        user_update["location"] = {"area": payload.location.area}
    if user_update:
        user_update["updatedAt"] = now
        await db.users.update_one({"_id": user["_id"]}, {"$set": user_update})
    return {"success": True, "data": serialize_worker_profile(profile)}


@router.patch("/me/availability")
async def update_my_availability(payload: UpdateAvailabilityInput, user: dict = Depends(require_role("worker"))):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)
    await db.workerprofiles.update_one({"_id": profile["_id"]}, {"$set": {"isOnline": payload.isOnline, "updatedAt": datetime.utcnow()}})
    profile["isOnline"] = payload.isOnline
    return {"success": True, "data": serialize_worker_profile(profile)}


@router.get("/me/earnings")
async def get_my_earnings(user: dict = Depends(require_role("worker"))):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)
    completed = await db.bookings.find({"worker": profile["_id"], "status": "completed"}).sort("completedAt", -1).to_list(length=None)
    customer_ids = [b["customer"] for b in completed]
    customers: dict = {}
    if customer_ids:
        docs = await db.users.find({"_id": {"$in": customer_ids}}, {"name": 1}).to_list(length=None)
        customers = {str(d["_id"]): d.get("name") for d in docs}

    total_earnings = sum(b.get("offeredPrice") or 0 for b in completed)
    now = datetime.utcnow()
    month_start = datetime(now.year, now.month, 1)
    this_month_earnings = sum(b.get("offeredPrice") or 0 for b in completed if b.get("completedAt") and b["completedAt"] >= month_start)
    recent_payouts = [
        {
            "bookingId": str(b["_id"]),
            "serviceCategory": b.get("serviceCategory"),
            "customerName": customers.get(str(b["customer"]), "Customer"),
            "amount": b.get("offeredPrice") or 0,
            "completedAt": iso(b.get("completedAt")),
        }
        for b in completed[:10]
    ]
    return {
        "success": True,
        "data": {
            "totalEarnings": total_earnings,
            "completedJobsCount": len(completed),
            "thisMonthEarnings": this_month_earnings,
            "recentPayouts": recent_payouts,
        },
    }
