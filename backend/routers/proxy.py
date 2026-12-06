"""/api/proxy/* — Endpoints for trusted proxies to manage non-smartphone workers.
Provides:
- Representation request with worker consent
- List managed workers and their statuses
- Manage worker availability and profile details
- Manage bookings on behalf of the represented worker (accept, decline, counter, complete)
- View proxy activity log
- Revoke representation
"""
from __future__ import annotations

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from pymongo import ReturnDocument

from lib.auth import require_db, require_role
from lib.booking_service import apply_worker_decision, build_customer_map, serialize_booking
from lib.db import db
from lib.errors import AppError
from lib.geo import calculate_haversine_distance, geocode_address
from lib.guards import assert_category, assert_phone_free
from lib.notify import notify
from lib.serialize import is_oid, to_oid
from lib.serializers import serialize_worker_profile
from models.auth_models import RequestWorkerRepresentationInput, UpdateAvailabilityInput, UpdateWorkerProfileInput
from models.booking_models import BookingWorkerStatusInput, CounterOfferInput
from models.constants import MAX_NEGOTIATION_ROUNDS

router = APIRouter(dependencies=[Depends(require_db), Depends(require_role("proxy"))], tags=["proxy"])


async def record_proxy_activity(proxy_user_id, action: str, worker_id=None, booking_id=None, details: str = ""):
    now = datetime.utcnow()
    await db.proxyactivitylogs.insert_one({
        "proxyUser": proxy_user_id,
        "worker": worker_id,
        "booking": booking_id,
        "action": action,
        "details": details,
        "createdAt": now,
    })


@router.get("/workers")
async def list_managed_workers(user: dict = Depends(require_role("proxy"))):
    """Lists all worker profiles authorized or pending authorization for this proxy."""
    auths = await db.proxyauthorizations.find({"proxyUser": user["_id"]}).sort("createdAt", -1).to_list(length=None)
    if not auths:
        return {"success": True, "data": []}

    worker_ids = [a["worker"] for a in auths]
    workers = await db.workerprofiles.find({"_id": {"$in": worker_ids}}).to_list(length=None)
    worker_map = {str(w["_id"]): w for w in workers}

    result = []
    for a in auths:
        wid = str(a["worker"])
        worker = worker_map.get(wid)
        if worker:
            serialized = serialize_worker_profile(worker)
            serialized["authorization"] = {
                "id": str(a["_id"]),
                "status": a.get("status", "pending"),
                "relationship": a.get("relationship", "Representative"),
                "consentGiven": a.get("consentGiven", True),
                "consentMethod": a.get("consentMethod", "verbal_confirmed"),
                "approvedAt": a.get("approvedAt").isoformat() if a.get("approvedAt") else None,
                "notes": a.get("notes", ""),
                "createdAt": a.get("createdAt").isoformat() if a.get("createdAt") else None,
            }
            result.append(serialized)

    return {"success": True, "data": result}


@router.post("/workers/request", status_code=201)
async def request_worker_representation(
    payload: RequestWorkerRepresentationInput,
    user: dict = Depends(require_role("proxy")),
):
    """Allows a proxy to onboard a worker without a smartphone and request authorization to represent them."""
    await assert_category(payload.serviceCategory)
    now = datetime.utcnow()

    # Check if worker profile exists by phone
    worker = await db.workerprofiles.find_one({"phone": payload.workerPhone})

    coords = None
    if payload.latitude is not None and payload.longitude is not None:
        coords = (payload.latitude, payload.longitude)
    else:
        coords = geocode_address(area=payload.area, city=payload.city, pincode=payload.pincode)

    loc_dict = {
        "area": payload.area,
        "city": payload.city or "Kalyan",
        "pincode": payload.pincode or "421301",
        "latitude": coords[0] if coords else None,
        "longitude": coords[1] if coords else None,
    }

    if not worker:
        # Create non-smartphone worker profile managed by proxy
        worker_doc = {
            "user": None,
            "channel": "proxy_managed",
            "fullName": payload.workerName,
            "phone": payload.workerPhone,
            "skills": payload.skills,
            "serviceCategory": payload.serviceCategory,
            "experienceYears": payload.experienceYears,
            "location": loc_dict,
            "preferredLanguage": payload.preferredLanguage,
            "availability": {
                "days": ["mon", "tue", "wed", "thu", "fri", "sat"],
                "shift": "full_day",
            },
            "ivrEnabled": False,
            "isOnline": True,
            "verificationStatus": "pending",
            "activationStatus": "inactive",
            "registeredBy": "proxy",
            "managedByProxy": user["_id"],
            "verifiedAt": None,
            "createdAt": now,
            "updatedAt": now,
        }
        res = await db.workerprofiles.insert_one(worker_doc)
        worker_doc["_id"] = res.inserted_id
        worker = worker_doc
    else:
        # If worker exists and is already active smartphone worker, disallow unless specified
        if worker.get("channel") == "smartphone" and worker.get("user"):
            raise AppError("This phone number belongs to an independent smartphone worker account", 400)
        # Update channel to proxy_managed
        await db.workerprofiles.update_one(
            {"_id": worker["_id"]},
            {"$set": {"channel": "proxy_managed", "managedByProxy": user["_id"], "updatedAt": now}}
        )

    # Check existing authorization
    existing_auth = await db.proxyauthorizations.find_one({"proxyUser": user["_id"], "worker": worker["_id"]})
    if existing_auth and existing_auth.get("status") == "approved":
        raise AppError("You are already the approved representative for this worker", 409)

    auth_doc = {
        "proxyUser": user["_id"],
        "worker": worker["_id"],
        "relationship": user.get("relationship", "Community Representative"),
        "consentGiven": payload.consentGiven,
        "consentMethod": payload.consentMethod,
        "status": "pending",  # Requires admin approval per prompt workflow
        "notes": payload.notes or "",
        "approvedAt": None,
        "approvedBy": None,
        "createdAt": now,
        "updatedAt": now,
    }

    if existing_auth:
        await db.proxyauthorizations.update_one({"_id": existing_auth["_id"]}, {"$set": auth_doc})
        auth_doc["_id"] = existing_auth["_id"]
    else:
        res = await db.proxyauthorizations.insert_one(auth_doc)
        auth_doc["_id"] = res.inserted_id

    await record_proxy_activity(
        proxy_user_id=user["_id"],
        action="requested_representation",
        worker_id=worker["_id"],
        details=f"Requested authorization to represent worker {payload.workerName} ({payload.workerPhone}) with {payload.consentMethod} consent.",
    )

    return {
        "success": True,
        "data": {
            "worker": serialize_worker_profile(worker),
            "authorizationId": str(auth_doc["_id"]),
            "status": "pending",
            "message": "Authorization request submitted with recorded consent. Pending Admin approval.",
        },
    }


@router.delete("/workers/{worker_id}/revoke")
async def revoke_worker_representation(worker_id: str, user: dict = Depends(require_role("proxy"))):
    """Allows a proxy or worker representative to revoke their representation."""
    if not is_oid(worker_id):
        raise AppError("Worker not found", 404)
    wid = to_oid(worker_id)
    auth = await db.proxyauthorizations.find_one({"proxyUser": user["_id"], "worker": wid})
    if not auth:
        raise AppError("No authorization found for this worker", 404)

    now = datetime.utcnow()
    await db.proxyauthorizations.update_one({"_id": auth["_id"]}, {"$set": {"status": "revoked", "revokedAt": now, "updatedAt": now}})
    
    # Check if worker has any other active proxy; if none, set inactive
    other_active = await db.proxyauthorizations.find_one({"worker": wid, "status": "approved", "_id": {"$ne": auth["_id"]}})
    if not other_active:
        await db.workerprofiles.update_one({"_id": wid}, {"$set": {"activationStatus": "inactive", "updatedAt": now}})

    await record_proxy_activity(
        proxy_user_id=user["_id"],
        action="revoked_representation",
        worker_id=wid,
        details="Proxy representation revoked by representative.",
    )

    return {"success": True, "data": {"revoked": True}}


async def _assert_approved_proxy(proxy_id, worker_id):
    auth = await db.proxyauthorizations.find_one({"proxyUser": proxy_id, "worker": worker_id, "status": "approved"})
    if not auth:
        raise AppError("You are not an approved representative for this worker", 403)
    return auth


@router.patch("/workers/{worker_id}/availability")
async def update_managed_worker_availability(
    worker_id: str,
    payload: UpdateAvailabilityInput,
    user: dict = Depends(require_role("proxy")),
):
    if not is_oid(worker_id):
        raise AppError("Worker not found", 404)
    wid = to_oid(worker_id)
    await _assert_approved_proxy(user["_id"], wid)

    now = datetime.utcnow()
    await db.workerprofiles.update_one({"_id": wid}, {"$set": {"isOnline": payload.isOnline, "updatedAt": now}})
    worker = await db.workerprofiles.find_one({"_id": wid})

    await record_proxy_activity(
        proxy_user_id=user["_id"],
        action="updated_availability",
        worker_id=wid,
        details=f"Updated worker online status to {'Online' if payload.isOnline else 'Offline'}",
    )
    return {"success": True, "data": serialize_worker_profile(worker)}


@router.patch("/workers/{worker_id}/profile")
async def update_managed_worker_profile(
    worker_id: str,
    payload: UpdateWorkerProfileInput,
    user: dict = Depends(require_role("proxy")),
):
    if not is_oid(worker_id):
        raise AppError("Worker not found", 404)
    wid = to_oid(worker_id)
    await _assert_approved_proxy(user["_id"], wid)

    now = datetime.utcnow()
    update: dict = {}
    if payload.fullName is not None:
        update["fullName"] = payload.fullName
    if payload.skills is not None:
        update["skills"] = payload.skills
    if payload.experienceYears is not None:
        update["experienceYears"] = payload.experienceYears
    if payload.location is not None:
        loc_dict = payload.location.model_dump()
        coords = None
        if payload.location.latitude is not None and payload.location.longitude is not None:
            coords = (payload.location.latitude, payload.location.longitude)
        else:
            coords = geocode_address(area=payload.location.area, city=payload.location.city, pincode=payload.location.pincode)
        loc_dict["latitude"] = coords[0] if coords else None
        loc_dict["longitude"] = coords[1] if coords else None
        update["location"] = loc_dict

    if payload.preferredLanguage is not None:
        update["preferredLanguage"] = payload.preferredLanguage
    if payload.availability is not None:
        update["availability"] = payload.availability.model_dump()

    if update:
        update["updatedAt"] = now
        await db.workerprofiles.update_one({"_id": wid}, {"$set": update})

    worker = await db.workerprofiles.find_one({"_id": wid})
    await record_proxy_activity(
        proxy_user_id=user["_id"],
        action="updated_profile",
        worker_id=wid,
        details="Updated managed worker profile details.",
    )
    return {"success": True, "data": serialize_worker_profile(worker)}


@router.get("/bookings")
async def list_proxy_bookings(user: dict = Depends(require_role("proxy"))):
    """Lists bookings for all workers represented by this proxy."""
    auths = await db.proxyauthorizations.find({"proxyUser": user["_id"], "status": "approved"}).to_list(length=None)
    if not auths:
        return {"success": True, "data": []}

    worker_ids = [a["worker"] for a in auths]
    bookings = await db.bookings.find({"worker": {"$in": worker_ids}}).sort("createdAt", -1).to_list(length=None)
    customer_map = await build_customer_map([b["customer"] for b in bookings])

    worker_docs = await db.workerprofiles.find({"_id": {"$in": worker_ids}}).to_list(length=None)
    worker_map = {str(w["_id"]): serialize_worker_profile(w) for w in worker_docs}

    serialized = []
    for b in bookings:
        s = serialize_booking(b, customer_map=customer_map)
        s["workerDetails"] = worker_map.get(str(b["worker"]))
        serialized.append(s)

    return {"success": True, "data": serialized}


@router.patch("/bookings/{booking_id}/status")
async def update_proxy_booking_status(
    booking_id: str,
    payload: BookingWorkerStatusInput,
    user: dict = Depends(require_role("proxy")),
):
    """Records the worker's actual decision (accept, reject, or complete) submitted via their proxy."""
    if not is_oid(booking_id):
        raise AppError("Booking not found", 404)
    booking = await db.bookings.find_one({"_id": to_oid(booking_id)})
    if not booking:
        raise AppError("Booking not found", 404)

    wid = booking["worker"]
    await _assert_approved_proxy(user["_id"], wid)
    worker = await db.workerprofiles.find_one({"_id": wid})

    if payload.status in ("accepted", "rejected"):
        updated_booking = await apply_worker_decision(booking_id, str(wid), payload.status)
        if not updated_booking:
            raise AppError("This request cannot be updated to this status at this stage", 409)
    else:
        now = datetime.utcnow()
        updated_booking = await db.bookings.find_one_and_update(
            {"_id": to_oid(booking_id), "worker": wid, "status": "accepted"},
            {"$set": {"status": "completed", "completedAt": now, "updatedAt": now}},
            return_document=ReturnDocument.AFTER,
        )
        if not updated_booking:
            raise AppError("Only accepted bookings can be marked complete", 400)
        await notify(
            booking["customer"],
            type="booking_completed",
            title="Job marked complete",
            body=f"{worker['fullName']} (via representative {user['name']}) marked your booking as complete.",
            booking=booking["_id"],
        )

    await record_proxy_activity(
        proxy_user_id=user["_id"],
        action=f"booking_{payload.status}",
        worker_id=wid,
        booking_id=booking["_id"],
        details=f"Recorded worker's decision to mark booking {payload.status}.",
    )

    return {"success": True, "data": serialize_booking(updated_booking)}


@router.post("/bookings/{booking_id}/counter")
async def proxy_counter_booking(
    booking_id: str,
    payload: CounterOfferInput,
    user: dict = Depends(require_role("proxy")),
):
    """Submits a counter-offer on behalf of the represented worker."""
    if not is_oid(booking_id):
        raise AppError("Booking not found", 404)
    booking = await db.bookings.find_one({"_id": to_oid(booking_id)})
    if not booking:
        raise AppError("Booking not found", 404)

    wid = booking["worker"]
    await _assert_approved_proxy(user["_id"], wid)
    worker = await db.workerprofiles.find_one({"_id": wid})

    now = datetime.utcnow()
    updated = await db.bookings.find_one_and_update(
        {
            "_id": to_oid(booking_id),
            "worker": wid,
            "status": {"$in": ["pending", "negotiating"]},
            "lastOfferBy": "customer",
            "round": {"$lt": MAX_NEGOTIATION_ROUNDS},
        },
        {
            "$push": {"negotiationHistory": {"by": "worker", "price": payload.price, "note": f"[Representative {user['name']}]: {payload.note or ''}", "at": now}},
            "$set": {"offeredPrice": payload.price, "lastOfferBy": "worker", "status": "negotiating", "updatedAt": now},
            "$inc": {"round": 1},
        },
        return_document=ReturnDocument.AFTER,
    )
    if not updated:
        if booking.get("round", 1) >= MAX_NEGOTIATION_ROUNDS:
            raise AppError(f"Maximum of {MAX_NEGOTIATION_ROUNDS} negotiation rounds reached", 400)
        raise AppError("There's no customer offer awaiting response", 409)

    await notify(
        booking["customer"],
        type="booking_countered",
        title="Price counter-offer",
        body=f"{worker['fullName']} (via {user['name']}) proposed ₹{payload.price}.",
        booking=booking["_id"],
    )

    await record_proxy_activity(
        proxy_user_id=user["_id"],
        action="counter_offer",
        worker_id=wid,
        booking_id=booking["_id"],
        details=f"Countered price to ₹{payload.price}",
    )

    return {"success": True, "data": serialize_booking(updated)}


@router.get("/activity")
async def get_proxy_activity(user: dict = Depends(require_role("proxy"))):
    """Returns the action audit log for this proxy representative."""
    logs = await db.proxyactivitylogs.find({"proxyUser": user["_id"]}).sort("createdAt", -1).limit(50).to_list(length=50)
    for l in logs:
        l["id"] = str(l["_id"])
        l["_id"] = str(l["_id"])
        l["createdAt"] = l["createdAt"].isoformat() if l.get("createdAt") else None
        if l.get("worker"):
            l["worker"] = str(l["worker"])
        if l.get("booking"):
            l["booking"] = str(l["booking"])
        if l.get("proxyUser"):
            l["proxyUser"] = str(l["proxyUser"])
    return {"success": True, "data": logs}
