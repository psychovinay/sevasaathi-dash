"""Thin wrapper over the Twilio Voice API. Used ONLY for IVR calls (never SMS/WhatsApp/etc.).
Credentials come exclusively from backend env vars — never hardcoded, never sent to the
frontend. If Twilio isn't configured yet, every call here is a documented no-op
(`skipped: True`) — this module never fabricates a successful call.
"""
from __future__ import annotations

import asyncio
import os
from urllib.parse import urlencode

from twilio.rest import Client as TwilioClient


def _cfg() -> dict:
    return {
        "account_sid": os.environ.get("TWILIO_ACCOUNT_SID", ""),
        "auth_token": os.environ.get("TWILIO_AUTH_TOKEN", ""),
        "from_number": os.environ.get("TWILIO_PHONE_NUMBER", ""),
        "public_app_url": os.environ.get("PUBLIC_APP_URL") or os.environ.get("APP_URL") or "",
    }


def is_twilio_configured() -> bool:
    c = _cfg()
    return bool(c["account_sid"] and c["auth_token"] and c["from_number"] and c["public_app_url"])


def _client() -> TwilioClient:
    c = _cfg()
    return TwilioClient(c["account_sid"], c["auth_token"])


def _base() -> str:
    return _cfg()["public_app_url"].rstrip("/")


# SevaSaathi's worker preferredLanguage -> a Twilio-supported <Say> TTS language code.
SAY_LANGUAGE = {
    "Marathi": "mr-IN",
    "Hindi": "hi-IN",
    "English": "en-IN",
    "Gujarati": "gu-IN",
    "Kannada": "kn-IN",
    "Tamil": "ta-IN",
    "Telugu": "te-IN",
    "Bengali": "bn-IN",
}


def say_language_for(preferred_language: str | None) -> str:
    return SAY_LANGUAGE.get(preferred_language or "", "en-IN")


def webhook_url(path: str, query: dict | None = None) -> str:
    qs = urlencode(query or {})
    return f"{_base()}/api/webhooks/twilio/{path}" + (f"?{qs}" if qs else "")


async def place_job_offer_call(booking: dict, worker: dict) -> dict:
    """Places an outbound call to a basic-phone worker about one booking. Returns
    {"skipped": True, "reason": ...} when Twilio isn't configured — callers must store that
    as ivrStatus="not_configured" on the booking, never as a fake success."""
    if not is_twilio_configured():
        return {"skipped": True, "reason": "Twilio is not configured (missing TWILIO_* env vars)"}
    query = {"bookingId": str(booking["_id"]), "workerId": str(worker["_id"])}
    c = _cfg()

    def _create_call():
        return _client().calls.create(
            from_=c["from_number"],
            to=worker["phone"],
            url=webhook_url("voice", query),
            method="POST",
            status_callback=webhook_url("status", query),
            status_callback_method="POST",
            status_callback_event=["initiated", "ringing", "answered", "completed"],
        )

    call = await asyncio.to_thread(_create_call)
    return {"skipped": False, "call_sid": call.sid, "raw": {"status": call.status}}
