"""Shared booking serialization + the atomic accept/reject/IVR-trigger helpers used by both
the authenticated booking routes and the Twilio IVR webhook (so a near-simultaneous app tap
and phone keypress can never both "win" and flip the booking twice).
"""
from __future__ import annotations

from datetime import datetime

from pymongo import ReturnDocument

from lib.db import db
from lib.notify import notify
from lib.serialize import is_oid, iso, to_oid
from lib.twilio_service import place_job_offer_call


def serialize_booking(doc: dict, worker_map: dict | None = None, customer_map: dict | None = None) -> dict:
    b = dict(doc)
    b["id"] = str(b.pop("_id"))
    b.pop("__v", None)
    b["round"] = b.get("round") or 1
    b["lastOfferBy"] = b.get("lastOfferBy") or "customer"
    b["negotiationHistory"] = [
        {"by": n["by"], "price": n["price"], "note": n.get("note", ""), "at": iso(n.get("at"))}
        for n in (b.get("negotiationHistory") or [])
    ]
    b["ivrStatus"] = b.get("ivrStatus") or "not_applicable"
    b["ivrCallSid"] = b.get("ivrCallSid")
    b["rating"] = b.get("rating")
    b["ratingComment"] = b.get("ratingComment", "")
    b["ratedAt"] = iso(b.get("ratedAt"))
    b["scheduledDate"] = iso(b.get("scheduledDate"))
    b["respondedAt"] = iso(b.get("respondedAt"))
    b["completedAt"] = iso(b.get("completedAt"))
    b["cancelledAt"] = iso(b.get("cancelledAt"))
    b["createdAt"] = iso(b.get("createdAt"))
    b["updatedAt"] = iso(b.get("updatedAt"))

    worker_id = b.get("worker")
    if worker_map is not None and worker_id is not None and str(worker_id) in worker_map:
        w = worker_map[str(worker_id)]
        b["worker"] = {
            "id": str(w["_id"]),
            "fullName": w.get("fullName"),
            "phone": w.get("phone"),
            "serviceCategory": w.get("serviceCategory"),
            "channel": w.get("channel"),
            "location": w.get("location", {}),
            "picture": w.get("_picture"),
            "proxy": w.get("_proxy"),
        }
    elif worker_id is not None:
        b["worker"] = str(worker_id)

    customer_id = b.get("customer")
    if customer_map is not None and customer_id is not None and str(customer_id) in customer_map:
        c = customer_map[str(customer_id)]
        b["customer"] = {"id": str(c["_id"]), "name": c.get("name"), "phone": c.get("phone"), "location": c.get("location", {})}
    elif customer_id is not None:
        b["customer"] = str(customer_id)
    return b


async def build_worker_map(worker_ids: list, include_picture: bool = False) -> dict:
    if not worker_ids:
        return {}
    docs = await db.workerprofiles.find({"_id": {"$in": worker_ids}}).to_list(length=None)
    picture_map: dict = {}
    if include_picture:
        user_ids = [d["user"] for d in docs if d.get("user")]
        if user_ids:
            users = await db.users.find({"_id": {"$in": user_ids}}, {"picture": 1}).to_list(length=None)
            picture_map = {str(u["_id"]): u.get("picture") for u in users}
    # Proxy representation lookup for proxy_managed workers
    proxy_map: dict = {}
    proxy_managed_ids = [d["_id"] for d in docs if d.get("channel") == "proxy_managed"]
    if proxy_managed_ids:
        auths = await db.proxyauthorizations.find({"worker": {"$in": proxy_managed_ids}, "status": "approved"}).to_list(length=None)
        if auths:
            p_ids = [a["proxyUser"] for a in auths]
            p_users = await db.users.find({"_id": {"$in": p_ids}}).to_list(length=None)
            p_user_dict = {str(u["_id"]): u for u in p_users}
            for a in auths:
                pu = p_user_dict.get(str(a["proxyUser"]))
                if pu:
                    proxy_map[str(a["worker"])] = {
                        "proxyName": pu.get("name"),
                        "proxyPhone": pu.get("phone"),
                        "relationship": a.get("relationship", "Representative"),
                    }

    out = {}
    for d in docs:
        wid = str(d["_id"])
        d["_picture"] = picture_map.get(str(d["user"])) if include_picture and d.get("user") else None
        d["_proxy"] = proxy_map.get(wid)
        out[wid] = d
    return out


async def build_customer_map(customer_ids: list) -> dict:
    if not customer_ids:
        return {}
    docs = await db.users.find({"_id": {"$in": customer_ids}}, {"name": 1, "phone": 1, "location": 1}).to_list(length=None)
    return {str(d["_id"]): d for d in docs}


async def rating_stats_for(worker_ids: list) -> dict:
    if not worker_ids:
        return {}
    pipeline = [
        {"$match": {"worker": {"$in": worker_ids}, "rating": {"$ne": None}}},
        {"$group": {"_id": "$worker", "avg": {"$avg": "$rating"}, "count": {"$sum": 1}}},
    ]
    rows = await db.bookings.aggregate(pipeline).to_list(length=None)
    return {str(r["_id"]): {"ratingAvg": round(r["avg"] * 10) / 10, "ratingCount": r["count"]} for r in rows}


async def apply_worker_decision(booking_id: str, worker_id: str, decision: str) -> dict | None:
    """Used by both the authenticated accept/reject route and the Twilio IVR webhook
    (digit 1/2) — the conditional filter (status + lastOfferBy) is the race guard."""
    if not is_oid(booking_id) or not is_oid(worker_id):
        return None
    now = datetime.utcnow()
    booking = await db.bookings.find_one_and_update(
        {"_id": to_oid(booking_id), "worker": to_oid(worker_id), "status": {"$in": ["pending", "negotiating"]}, "lastOfferBy": "customer"},
        {"$set": {"status": decision, "respondedAt": now, "updatedAt": now}},
        return_document=ReturnDocument.AFTER,
    )
    if booking:
        worker = await db.workerprofiles.find_one({"_id": to_oid(worker_id)}, {"fullName": 1})
        await notify(
            booking["customer"],
            type="booking_accepted" if decision == "accepted" else "booking_rejected",
            title="Booking accepted!" if decision == "accepted" else "Booking declined",
            body=f"{(worker or {}).get('fullName', 'The worker')} {'accepted' if decision == 'accepted' else 'declined'} your booking request.",
            booking=booking["_id"],
        )
    return booking


async def maybe_trigger_ivr(booking_doc: dict, worker_doc: dict) -> None:
    """Fires the IVR call for a basic-phone worker right after a booking is created. Never
    blocks or fails the booking itself — any Twilio error (or missing config) is recorded on
    the booking + a CallLog row, never swallowed and never reported as a fake success."""
    if worker_doc["channel"] != "basic_phone":
        return
    now = datetime.utcnow()
    base_log = {
        "booking": booking_doc["_id"],
        "worker": worker_doc["_id"],
        "direction": "outbound",
        "purpose": "job_offer",
        "toPhone": worker_doc["phone"],
        "fromPhone": "",
        "digits": "",
        "durationSeconds": None,
        "recordingUrl": None,
        "createdAt": now,
        "updatedAt": now,
    }
    try:
        result = await place_job_offer_call(booking_doc, worker_doc)
        if result.get("skipped"):
            booking_doc["ivrStatus"] = "not_configured"
            await db.calllogs.insert_one({**base_log, "callSid": None, "status": "failed", "failureReason": result["reason"], "rawPayload": None})
        else:
            booking_doc["ivrStatus"] = "queued"
            booking_doc["ivrCallSid"] = result["call_sid"]
            await db.calllogs.insert_one({**base_log, "callSid": result["call_sid"], "status": "queued", "failureReason": "", "rawPayload": result.get("raw")})
    except Exception as exc:  # noqa: BLE001 - never faked, never swallowed
        booking_doc["ivrStatus"] = "failed"
        await db.calllogs.insert_one({**base_log, "callSid": None, "status": "failed", "failureReason": str(exc), "rawPayload": None})
    await db.bookings.update_one(
        {"_id": booking_doc["_id"]},
        {"$set": {"ivrStatus": booking_doc["ivrStatus"], "ivrCallSid": booking_doc.get("ivrCallSid"), "updatedAt": datetime.utcnow()}},
    )
