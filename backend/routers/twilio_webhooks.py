"""/api/webhooks/twilio/* — Twilio calls these directly (no cookie session; verified via the
X-Twilio-Signature header, fail-closed if TWILIO_AUTH_TOKEN isn't configured). Mirrors
backend/src/controllers/twilio.controller.js.
"""
from __future__ import annotations

import os
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response
from twilio.request_validator import RequestValidator
from twilio.twiml.voice_response import Gather, VoiceResponse

from lib.auth import require_db
from lib.booking_service import apply_worker_decision
from lib.db import db
from lib.serialize import is_oid, to_oid
from lib.twilio_service import say_language_for, webhook_url

router = APIRouter(dependencies=[Depends(require_db)], tags=["twilio-webhooks"])

KNOWN_CALL_STATUSES = {"queued", "initiated", "ringing", "in-progress", "completed", "failed", "busy", "no-answer", "unknown"}


def _normalize_call_status(raw: str | None) -> str:
    s = (raw or "unknown").lower()
    if s in KNOWN_CALL_STATUSES:
        return s
    if s in ("in_progress", "answered"):
        return "in-progress"
    if s in ("no_answer", "noanswer"):
        return "no-answer"
    if s in ("canceled", "cancelled"):
        return "failed"
    return "unknown"


def _verify_signature(request: Request, form: dict) -> bool:
    auth_token = os.environ.get("TWILIO_AUTH_TOKEN", "")
    if not auth_token:
        return False
    signature = request.headers.get("X-Twilio-Signature", "")
    base = (os.environ.get("PUBLIC_APP_URL") or os.environ.get("APP_URL") or "").rstrip("/")
    url = f"{base}{request.url.path}"
    if request.url.query:
        url += f"?{request.url.query}"
    return RequestValidator(auth_token).validate(url, form, signature)


def _reject_unsigned() -> Response:
    import json

    return Response(
        status_code=403,
        media_type="application/json",
        content=json.dumps({"success": False, "error": {"message": "Invalid or missing Twilio signature", "status": 403}}),
    )


def _twiml(vr: VoiceResponse) -> Response:
    return Response(content=str(vr), media_type="application/xml")


@router.post("/voice")
async def handle_voice(request: Request):
    form = dict(await request.form())
    if not _verify_signature(request, form):
        return _reject_unsigned()
    booking_id = request.query_params.get("bookingId")
    worker_id = request.query_params.get("workerId")
    vr = VoiceResponse()
    booking = await db.bookings.find_one({"_id": to_oid(booking_id)}) if booking_id and is_oid(booking_id) else None
    worker = await db.workerprofiles.find_one({"_id": to_oid(worker_id)}) if worker_id and is_oid(worker_id) else None
    lang = say_language_for(worker.get("preferredLanguage") if worker else None)

    if not booking or not worker:
        vr.say("Sorry, this job request is no longer available. Goodbye.", language=lang)
        vr.hangup()
        return _twiml(vr)

    price_text = f" The offered price is {int(booking['offeredPrice'])} rupees." if booking.get("offeredPrice") else ""
    gather = Gather(input="dtmf", num_digits=1, timeout=8, action=webhook_url("gather", {"bookingId": booking_id, "workerId": worker_id}), method="POST")
    gather.say(f"Hello. You have a new {booking['serviceCategory']} job request in {booking['area']}.{price_text} Press 1 to accept, or press 2 to reject.", language=lang)
    vr.append(gather)
    vr.say("We did not receive your response. Goodbye.", language=lang)
    vr.hangup()
    return _twiml(vr)


@router.post("/gather")
async def handle_gather(request: Request):
    form = dict(await request.form())
    if not _verify_signature(request, form):
        return _reject_unsigned()
    booking_id = request.query_params.get("bookingId")
    worker_id = request.query_params.get("workerId")
    digits = form.get("Digits", "")
    call_sid = form.get("CallSid")
    worker = await db.workerprofiles.find_one({"_id": to_oid(worker_id)}) if worker_id and is_oid(worker_id) else None
    lang = say_language_for(worker.get("preferredLanguage") if worker else None)
    now = datetime.utcnow()

    await db.calllogs.update_one(
        {"callSid": call_sid},
        {
            "$set": {"digits": digits, "rawPayload": form, "updatedAt": now},
            "$setOnInsert": {
                "direction": "outbound",
                "purpose": "job_offer",
                "booking": to_oid(booking_id) if booking_id and is_oid(booking_id) else None,
                "worker": to_oid(worker_id) if worker_id and is_oid(worker_id) else None,
                "status": "in-progress",
                "createdAt": now,
                "fromPhone": "",
                "toPhone": "",
                "durationSeconds": None,
                "recordingUrl": None,
                "failureReason": "",
            },
        },
        upsert=True,
    )

    vr = VoiceResponse()
    if digits in ("1", "2") and booking_id and worker_id:
        await apply_worker_decision(booking_id, worker_id, "accepted" if digits == "1" else "rejected")
        vr.say("You accepted this job. Thank you." if digits == "1" else "You rejected this job.", language=lang)
    else:
        vr.say("Invalid input. Goodbye.", language=lang)
    vr.hangup()
    return _twiml(vr)


@router.post("/status")
async def handle_status(request: Request, background_tasks: BackgroundTasks):
    form = dict(await request.form())
    if not _verify_signature(request, form):
        return _reject_unsigned()
    booking_id = request.query_params.get("bookingId")
    worker_id = request.query_params.get("workerId")
    call_sid = form.get("CallSid")

    async def _post_process() -> None:
        if not call_sid:
            return
        try:
            status = _normalize_call_status(form.get("CallStatus"))
            now = datetime.utcnow()
            duration_raw = form.get("CallDuration", "")
            update = {
                "status": status,
                "durationSeconds": int(duration_raw) if duration_raw.isdigit() else None,
                "recordingUrl": form.get("RecordingUrl") or None,
                "rawPayload": form,
                "updatedAt": now,
            }
            if status in ("failed", "busy", "no-answer"):
                update["failureReason"] = form.get("ErrorMessage") or status
            await db.calllogs.update_one(
                {"callSid": call_sid},
                {
                    "$set": update,
                    "$setOnInsert": {
                        "direction": "outbound",
                        "purpose": "job_offer",
                        "booking": to_oid(booking_id) if booking_id and is_oid(booking_id) else None,
                        "worker": to_oid(worker_id) if worker_id and is_oid(worker_id) else None,
                        "createdAt": now,
                        "fromPhone": "",
                        "toPhone": "",
                        "digits": "",
                        "failureReason": "",
                    },
                },
                upsert=True,
            )
            if booking_id and is_oid(booking_id):
                await db.bookings.update_one({"_id": to_oid(booking_id)}, {"$set": {"ivrStatus": status, "ivrCallSid": call_sid, "updatedAt": now}})
        except Exception as exc:  # noqa: BLE001 - response already sent, log only
            print(f"[twilio] status webhook post-processing failed: {exc}")

    background_tasks.add_task(_post_process)
    return Response(status_code=200)


@router.post("/inbound")
async def handle_inbound(request: Request):
    form = dict(await request.form())
    if not _verify_signature(request, form):
        return _reject_unsigned()
    now = datetime.utcnow()
    await db.calllogs.insert_one(
        {
            "callSid": form.get("CallSid"),
            "direction": "inbound",
            "purpose": "registration_assistance",
            "fromPhone": form.get("From", ""),
            "toPhone": form.get("To", ""),
            "status": "in-progress",
            "rawPayload": form,
            "booking": None,
            "worker": None,
            "digits": "",
            "durationSeconds": None,
            "recordingUrl": None,
            "failureReason": "",
            "createdAt": now,
            "updatedAt": now,
        }
    )
    vr = VoiceResponse()
    vr.say("Thank you for calling SevaSaathi. An admin will contact you shortly to complete your registration. Goodbye.", language="en-IN")
    vr.hangup()
    return _twiml(vr)
