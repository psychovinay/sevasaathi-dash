"""/api/bookings/* — booking creation, negotiation, cancellation, rating, and the per-booking
chat thread. Mirrors backend/src/controllers/booking.controller.js + message.controller.js.
"""
from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends
from pymongo import ReturnDocument

from lib.auth import get_current_user, require_db, require_role
from lib.booking_service import apply_worker_decision, build_customer_map, build_worker_map, maybe_trigger_ivr, serialize_booking
from lib.db import db
from lib.errors import AppError
from lib.guards import assert_category
from lib.notify import notify
from lib.serialize import is_oid, to_oid
from lib.serializers import serialize_message
from models.booking_models import (
    BookingWorkerStatusInput,
    CounterOfferInput,
    CreateBookingInput,
    RateBookingInput,
    RespondToCounterInput,
    SendMessageInput,
)
from models.constants import MAX_NEGOTIATION_ROUNDS

router = APIRouter(dependencies=[Depends(require_db)], tags=["bookings"])


@router.post("", status_code=201)
async def create_booking(payload: CreateBookingInput, user: dict = Depends(require_role("customer"))):
    if not is_oid(payload.workerId):
        raise AppError("Worker not found", 404)
    worker = await db.workerprofiles.find_one({"_id": to_oid(payload.workerId)})
    if not worker:
        raise AppError("Worker not found", 404)
    if worker["verificationStatus"] != "verified" or worker["activationStatus"] != "active":
        raise AppError("This worker is not currently available for booking", 400)
    await assert_category(payload.serviceCategory)

    now = datetime.utcnow()
    scheduled = None
    if payload.scheduledDate:
        try:
            scheduled = datetime.fromisoformat(payload.scheduledDate.replace("Z", "+00:00"))
        except ValueError:
            scheduled = None
    negotiation_history = []
    if payload.offeredPrice is not None:
        negotiation_history = [{"by": "customer", "price": payload.offeredPrice, "note": payload.notes or "", "at": now}]

    booking_doc = {
        "customer": user["_id"],
        "worker": worker["_id"],
        "serviceCategory": payload.serviceCategory,
        "area": payload.area,
        "notes": payload.notes,
        "offeredPrice": payload.offeredPrice,
        "scheduledDate": scheduled,
        "status": "pending",
        "round": 1,
        "lastOfferBy": "customer",
        "negotiationHistory": negotiation_history,
        "respondedAt": None,
        "completedAt": None,
        "cancelledAt": None,
        "ivrStatus": "queued" if worker["channel"] == "basic_phone" else "not_applicable",
        "ivrCallSid": None,
        "rating": None,
        "ratingComment": "",
        "ratedAt": None,
        "createdAt": now,
        "updatedAt": now,
    }
    result = await db.bookings.insert_one(booking_doc)
    booking_doc["_id"] = result.inserted_id
    await maybe_trigger_ivr(booking_doc, worker)
    # Smartphone workers get an in-app notification instead of a call.
    # Proxy-managed workers notify their proxy representative
    if worker.get("channel") == "proxy_managed" and worker.get("managedByProxy"):
        await notify(
            worker["managedByProxy"],
            type="booking_created",
            title="New booking for your represented worker",
            body=f"{user['name']} requested {payload.serviceCategory} service for {worker['fullName']} in {payload.area}.",
            booking=booking_doc["_id"],
        )
    elif worker.get("user"):
        await notify(
            worker.get("user"),
            type="booking_created",
            title="New booking request",
            body=f"{user['name']} requested {payload.serviceCategory} service in {payload.area}.",
            booking=booking_doc["_id"],
        )
    return {"success": True, "data": serialize_booking(booking_doc)}


@router.get("/me")
async def list_my_bookings(user: dict = Depends(require_role("customer"))):
    items = await db.bookings.find({"customer": user["_id"]}).sort("createdAt", -1).to_list(length=None)
    worker_map = await build_worker_map([b["worker"] for b in items], include_picture=True)
    return {"success": True, "data": [serialize_booking(b, worker_map=worker_map) for b in items]}


@router.patch("/{booking_id}/cancel")
async def cancel_booking(booking_id: str, user: dict = Depends(require_role("customer"))):
    if not is_oid(booking_id):
        raise AppError("Booking not found", 404)
    booking = await db.bookings.find_one({"_id": to_oid(booking_id), "customer": user["_id"]})
    if not booking:
        raise AppError("Booking not found", 404)
    if booking["status"] not in ("pending", "negotiating", "accepted"):
        raise AppError("This booking can no longer be cancelled", 400)
    now = datetime.utcnow()
    await db.bookings.update_one({"_id": booking["_id"]}, {"$set": {"status": "cancelled", "cancelledAt": now, "updatedAt": now}})
    booking.update({"status": "cancelled", "cancelledAt": now})
    worker = await db.workerprofiles.find_one({"_id": booking["worker"]}, {"user": 1})
    if worker and worker.get("user"):
        await notify(worker["user"], type="booking_cancelled", title="Booking cancelled", body=f"{user['name']} cancelled a booking request.", booking=booking["_id"])
    return {"success": True, "data": serialize_booking(booking)}


@router.post("/{booking_id}/respond")
async def respond_to_counter(booking_id: str, payload: RespondToCounterInput, user: dict = Depends(require_role("customer"))):
    if payload.action == "counter" and payload.price is None:
        raise AppError("Enter your counter price", 422, [{"field": "price", "message": "Enter your counter price"}])
    if not is_oid(booking_id):
        raise AppError("Booking not found", 404)
    now = datetime.utcnow()
    filter_ = {"_id": to_oid(booking_id), "customer": user["_id"], "status": {"$in": ["pending", "negotiating"]}, "lastOfferBy": "worker"}
    if payload.action == "accept":
        update = {"$set": {"status": "accepted", "respondedAt": now, "updatedAt": now}}
    elif payload.action == "reject":
        update = {"$set": {"status": "rejected", "respondedAt": now, "updatedAt": now}}
    else:
        filter_["round"] = {"$lt": MAX_NEGOTIATION_ROUNDS}
        update = {
            "$push": {"negotiationHistory": {"by": "customer", "price": payload.price, "note": payload.note or "", "at": now}},
            "$set": {"offeredPrice": payload.price, "lastOfferBy": "customer", "status": "negotiating", "updatedAt": now},
            "$inc": {"round": 1},
        }
    booking = await db.bookings.find_one_and_update(filter_, update, return_document=ReturnDocument.AFTER)
    if not booking:
        existing = await db.bookings.find_one({"_id": to_oid(booking_id), "customer": user["_id"]})
        if not existing:
            raise AppError("Booking not found", 404)
        if payload.action == "counter" and existing.get("round", 1) >= MAX_NEGOTIATION_ROUNDS:
            raise AppError(f"Maximum of {MAX_NEGOTIATION_ROUNDS} negotiation rounds reached — please accept or reject", 400)
        raise AppError("There's no counter-offer from the worker awaiting your response", 409)

    worker = await db.workerprofiles.find_one({"_id": booking["worker"]}, {"user": 1})
    if worker and worker.get("user"):
        if payload.action == "counter":
            ntype, title, body = "booking_countered", "Customer countered", f"{user['name']} proposed ₹{payload.price} for your booking."
        elif payload.action == "accept":
            ntype, title, body = "booking_accepted", "Booking confirmed!", f"{user['name']} accepted your price offer."
        else:
            ntype, title, body = "booking_rejected", "Booking declined", f"{user['name']} declined your price offer."
        await notify(worker["user"], type=ntype, title=title, body=body, booking=booking["_id"])
    return {"success": True, "data": serialize_booking(booking)}


@router.post("/{booking_id}/rating")
async def rate_booking(booking_id: str, payload: RateBookingInput, user: dict = Depends(require_role("customer"))):
    if not is_oid(booking_id):
        raise AppError("Booking not found", 404)
    now = datetime.utcnow()
    booking = await db.bookings.find_one_and_update(
        {"_id": to_oid(booking_id), "customer": user["_id"], "status": "completed"},
        {"$set": {"rating": payload.rating, "ratingComment": payload.comment or "", "ratedAt": now, "updatedAt": now}},
        return_document=ReturnDocument.AFTER,
    )
    if not booking:
        exists = await db.bookings.find_one({"_id": to_oid(booking_id), "customer": user["_id"]})
        raise AppError("Only a completed booking can be rated" if exists else "Booking not found", 400 if exists else 404)
    return {"success": True, "data": serialize_booking(booking)}


@router.get("/worker")
async def list_worker_bookings(user: dict = Depends(require_role("worker"))):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)
    items = await db.bookings.find({"worker": profile["_id"]}).sort("createdAt", -1).to_list(length=None)
    customer_map = await build_customer_map([b["customer"] for b in items])
    return {"success": True, "data": [serialize_booking(b, customer_map=customer_map) for b in items]}


@router.patch("/{booking_id}/status")
async def update_booking_status(booking_id: str, payload: BookingWorkerStatusInput, user: dict = Depends(require_role("worker"))):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)
    if not is_oid(booking_id):
        raise AppError("Booking not found", 404)

    if payload.status in ("accepted", "rejected"):
        booking = await apply_worker_decision(booking_id, str(profile["_id"]), payload.status)
        if not booking:
            exists = await db.bookings.find_one({"_id": to_oid(booking_id), "worker": profile["_id"]})
            if not exists:
                raise AppError("Booking not found", 404)
            raise AppError(
                "This request is no longer awaiting a direct accept/reject — it may already be answered, or it's your turn to counter instead",
                409,
            )
    else:
        now = datetime.utcnow()
        booking = await db.bookings.find_one_and_update(
            {"_id": to_oid(booking_id), "worker": profile["_id"], "status": "accepted"},
            {"$set": {"status": "completed", "completedAt": now, "updatedAt": now}},
            return_document=ReturnDocument.AFTER,
        )
        if not booking:
            exists = await db.bookings.find_one({"_id": to_oid(booking_id), "worker": profile["_id"]})
            raise AppError("Only accepted bookings can be marked complete" if exists else "Booking not found", 400 if exists else 404)
        await notify(booking["customer"], type="booking_completed", title="Job marked complete", body=f"{profile['fullName']} marked your booking as complete.", booking=booking["_id"])
    return {"success": True, "data": serialize_booking(booking)}


@router.post("/{booking_id}/counter")
async def counter_as_worker(booking_id: str, payload: CounterOfferInput, user: dict = Depends(require_role("worker"))):
    profile = await db.workerprofiles.find_one({"user": user["_id"]})
    if not profile:
        raise AppError("Worker profile not completed yet", 404)
    if not is_oid(booking_id):
        raise AppError("Booking not found", 404)
    now = datetime.utcnow()
    booking = await db.bookings.find_one_and_update(
        {
            "_id": to_oid(booking_id),
            "worker": profile["_id"],
            "status": {"$in": ["pending", "negotiating"]},
            "lastOfferBy": "customer",
            "round": {"$lt": MAX_NEGOTIATION_ROUNDS},
        },
        {
            "$push": {"negotiationHistory": {"by": "worker", "price": payload.price, "note": payload.note or "", "at": now}},
            "$set": {"offeredPrice": payload.price, "lastOfferBy": "worker", "status": "negotiating", "updatedAt": now},
            "$inc": {"round": 1},
        },
        return_document=ReturnDocument.AFTER,
    )
    if not booking:
        existing = await db.bookings.find_one({"_id": to_oid(booking_id), "worker": profile["_id"]})
        if not existing:
            raise AppError("Booking not found", 404)
        if existing.get("round", 1) >= MAX_NEGOTIATION_ROUNDS:
            raise AppError(f"Maximum of {MAX_NEGOTIATION_ROUNDS} negotiation rounds reached — please accept or reject", 400)
        raise AppError("There's no offer from the customer awaiting your response", 409)
    await notify(booking["customer"], type="booking_countered", title="New price offer", body=f"{profile['fullName']} proposed ₹{payload.price} for your booking.", booking=booking["_id"])
    return {"success": True, "data": serialize_booking(booking)}


async def _load_owned_booking(booking_id: str, user: dict) -> dict:
    """Resolves :id to a booking the signed-in user actually owns — chat is scoped to those
    two parties only, 404 for anyone else (never 403, so a wrong id doesn't leak existence)."""
    if not is_oid(booking_id):
        raise AppError("Booking not found", 404)
    booking = await db.bookings.find_one({"_id": to_oid(booking_id)})
    if not booking:
        raise AppError("Booking not found", 404)
    if user["role"] == "customer":
        if booking["customer"] != user["_id"]:
            raise AppError("Booking not found", 404)
    elif user["role"] == "worker":
        profile = await db.workerprofiles.find_one({"user": user["_id"]})
        if not profile or booking["worker"] != profile["_id"]:
            raise AppError("Booking not found", 404)
    else:
        raise AppError("Booking not found", 404)
    return booking


@router.get("/{booking_id}/messages")
async def list_messages(booking_id: str, user: dict = Depends(get_current_user)):
    await _load_owned_booking(booking_id, user)
    items = await db.messages.find({"booking": to_oid(booking_id)}).sort("createdAt", 1).to_list(length=None)
    return {"success": True, "data": [serialize_message(m) for m in items]}


@router.post("/{booking_id}/messages", status_code=201)
async def send_message(booking_id: str, payload: SendMessageInput, user: dict = Depends(get_current_user)):
    booking = await _load_owned_booking(booking_id, user)
    now = datetime.utcnow()
    doc = {"booking": to_oid(booking_id), "by": user["role"], "text": payload.text, "createdAt": now, "updatedAt": now}
    result = await db.messages.insert_one(doc)
    doc["_id"] = result.inserted_id
    preview = f"{payload.text[:80]}…" if len(payload.text) > 80 else payload.text
    if user["role"] == "customer":
        worker = await db.workerprofiles.find_one({"_id": booking["worker"]}, {"user": 1})
        if worker and worker.get("user"):
            await notify(worker["user"], type="new_message", title=f"New message from {user['name']}", body=preview, booking=booking["_id"])
    else:
        await notify(booking["customer"], type="new_message", title=f"New message from {user['name']}", body=preview, booking=booking["_id"])
    return {"success": True, "data": serialize_message(doc)}
