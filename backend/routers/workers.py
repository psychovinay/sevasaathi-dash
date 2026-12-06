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
from lib.geo import calculate_haversine_distance, geocode_address
from lib.guards import assert_category, assert_phone_free
from lib.serialize import iso
from lib.serializers import serialize_worker_profile, serialize_worker_search
from models.auth_models import CompleteWorkerProfileInput, UpdateAvailabilityInput, UpdateWorkerProfileInput

router = APIRouter(dependencies=[Depends(require_db)], tags=["workers"])


@router.get("/search")
async def search_workers(
    serviceCategory: str | None = None,
    area: str | None = None,
    lat: float | None = None,
    lng: float | None = None,
    radius: float | None = 25.0,  # Default 25 KM radius
    expandRadius: bool = False,
):
    filter_: dict = {"verificationStatus": "verified", "activationStatus": "active"}
    if serviceCategory:
        filter_["serviceCategory"] = serviceCategory.strip().lower()

    # Determine reference coordinates
    ref_coords = None
    if lat is not None and lng is not None:
        ref_coords = (lat, lng)
    elif area:
        ref_coords = geocode_address(area=area)
        # Also keep area text fallback if no coordinates
        if not ref_coords:
            filter_["location.area"] = {"$regex": re.escape(area.strip()), "$options": "i"}

    # Fetch eligible workers
    workers = await db.workerprofiles.find(filter_).sort([("channel", 1), ("experienceYears", -1)]).limit(100).to_list(length=100)
    
    effective_radius = (radius or 25.0) if not expandRadius else 500.0

    # Calculate distance for each worker and enrich
    enriched_workers = []
    for w in workers:
        w_loc = w.get("location") or {}
        w_lat = w_loc.get("latitude")
        w_lon = w_loc.get("longitude")
        if w_lat is None or w_lon is None:
            # Fallback geocode worker location
            w_coords = geocode_address(area=w_loc.get("area"), city=w_loc.get("city"), pincode=w_loc.get("pincode"))
            if w_coords:
                w_lat, w_lon = w_coords

        dist = None
        if ref_coords and w_lat is not None and w_lon is not None:
            dist = calculate_haversine_distance(ref_coords[0], ref_coords[1], w_lat, w_lon)

        w["distanceKm"] = dist

        # Radius filter: default 25 KM (or user-specified radius) unless expandRadius=True
        if ref_coords and dist is not None:
            if dist <= effective_radius:
                enriched_workers.append(w)
        else:
            # If no ref coordinates, include all matched by text
            enriched_workers.append(w)

    # Sort primarily by nearest distance first when distance is available
    if ref_coords:
        enriched_workers.sort(key=lambda x: (x.get("distanceKm") is None, x.get("distanceKm") if x.get("distanceKm") is not None else 9999))

    stats = await rating_stats_for([w["_id"] for w in enriched_workers])
    user_ids = [w["user"] for w in enriched_workers if w.get("user")]
    picture_map: dict = {}
    if user_ids:
        users = await db.users.find({"_id": {"$in": user_ids}}, {"picture": 1}).to_list(length=None)
        picture_map = {str(u["_id"]): u.get("picture") for u in users}

    # Fetch proxy information for proxy_managed workers
    proxy_map: dict = {}
    managed_worker_ids = [w["_id"] for w in enriched_workers if w.get("channel") == "proxy_managed"]
    if managed_worker_ids:
        auths = await db.proxyauthorizations.find({"worker": {"$in": managed_worker_ids}, "status": "approved"}).to_list(length=None)
        p_ids = [a["proxyUser"] for a in auths]
        p_users = await db.users.find({"_id": {"$in": p_ids}}).to_list(length=None)
        p_user_dict = {str(u["_id"]): u for u in p_user_dict_list} if (p_user_dict_list := p_users) else {}
        for a in auths:
            w_id = str(a["worker"])
            pu = p_user_dict.get(str(a["proxyUser"]))
            if pu:
                proxy_map[w_id] = {
                    "proxyId": str(pu["_id"]),
                    "proxyName": pu.get("name"),
                    "relationship": a.get("relationship") or pu.get("relationship", "Representative"),
                    "proxyPhone": pu.get("phone"),
                }

    serialized = []
    for w in enriched_workers:
        s = serialize_worker_search(w, stats, picture_map)
        s["distanceKm"] = w.get("distanceKm")
        s["proxy"] = proxy_map.get(str(w["_id"]))
        serialized.append(s)

    return {
        "success": True,
        "data": serialized,
        "meta": {
            "refLocation": {"lat": ref_coords[0], "lng": ref_coords[1]} if ref_coords else None,
            "radiusKm": effective_radius if ref_coords else None,
            "expanded": expandRadius,
            "totalFound": len(serialized),
        }
    }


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
    coords = None
    loc_input = payload.location.model_dump()
    if payload.location.latitude is not None and payload.location.longitude is not None:
        coords = (payload.location.latitude, payload.location.longitude)
    else:
        coords = geocode_address(area=payload.location.area, city=payload.location.city, pincode=payload.location.pincode)
    loc_input["latitude"] = coords[0] if coords else None
    loc_input["longitude"] = coords[1] if coords else None

    doc = {
        "user": user["_id"],
        "channel": "smartphone",
        "fullName": user["name"],
        "phone": payload.phone,
        "skills": payload.skills,
        "serviceCategory": payload.serviceCategory,
        "experienceYears": payload.experienceYears,
        "location": loc_input,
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
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"phone": payload.phone, "location": loc_input, "updatedAt": now}})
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


@router.get("/jobs/nearby")
async def get_nearby_jobs(
    lat: float | None = None,
    lng: float | None = None,
    radius: float | None = 25.0,
    expandRadius: bool = False,
    user: dict = Depends(require_role("worker")),
):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)

    # Determine reference coordinates
    ref_coords = None
    if lat is not None and lng is not None:
        ref_coords = (lat, lng)
    else:
        w_loc = profile.get("location") or {}
        if w_loc.get("latitude") and w_loc.get("longitude"):
            ref_coords = (w_loc["latitude"], w_loc["longitude"])
        else:
            ref_coords = geocode_address(area=w_loc.get("area"), city=w_loc.get("city"), pincode=w_loc.get("pincode"))

    category = profile.get("serviceCategory")
    # Available bookings in worker's skill category that are pending or in their area
    filter_: dict = {"serviceCategory": category, "status": "pending"}
    bookings = await db.bookings.find(filter_).sort("createdAt", -1).limit(50).to_list(length=50)

    customer_map = await build_customer_map([b["customer"] for b in bookings])
    effective_radius = (radius or 25.0) if not expandRadius else 100.0

    enriched = []
    for b in bookings:
        c = customer_map.get(str(b["customer"])) or {}
        c_loc = c.get("location") or {}
        c_lat = c_loc.get("latitude")
        c_lon = c_loc.get("longitude")
        if c_lat is None or c_lon is None:
            c_coords = geocode_address(area=b.get("area") or c_loc.get("area"))
            if c_coords:
                c_lat, c_lon = c_coords

        dist = None
        if ref_coords and c_lat is not None and c_lon is not None:
            dist = calculate_haversine_distance(ref_coords[0], ref_coords[1], c_lat, c_lon)

        sb = serialize_booking(b, customer_map=customer_map)
        sb["distanceKm"] = dist

        if ref_coords and dist is not None:
            if dist <= effective_radius:
                enriched.append(sb)
        else:
            enriched.append(sb)

    if ref_coords:
        enriched.sort(key=lambda x: (x.get("distanceKm") is None, x.get("distanceKm") or 9999))

    return {
        "success": True,
        "data": enriched,
        "meta": {
            "refLocation": {"lat": ref_coords[0], "lng": ref_coords[1]} if ref_coords else None,
            "radiusKm": effective_radius if ref_coords else None,
            "expanded": expandRadius,
            "totalFound": len(enriched),
        },
    }


@router.get("/me/earnings")
async def get_my_earnings(user: dict = Depends(require_role("worker"))):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)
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
