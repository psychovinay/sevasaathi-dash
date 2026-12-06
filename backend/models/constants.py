"""Shared constants (mirrors backend/src/models/WorkerProfile.js, Booking.js enums) and
reusable Pydantic field validators (mirrors backend/src/validators/schemas.js).
"""
from __future__ import annotations

import re
from typing import Literal

ROLES = ["customer", "worker", "admin", "proxy"]
CHANNELS = ["smartphone", "basic_phone", "proxy_managed"]
LANGUAGES = ["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali"]
WEEK_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
SHIFTS = ["morning", "afternoon", "evening", "full_day", "flexible"]
VERIFICATION = ["pending", "verified", "rejected"]
ACTIVATION = ["active", "inactive"]
BOOKING_STATUSES = ["pending", "negotiating", "accepted", "rejected", "completed", "cancelled"]
OFFER_BY = ["customer", "worker"]
MAX_NEGOTIATION_ROUNDS = 3
IVR_STATUSES = [
    "not_applicable",
    "not_configured",
    "queued",
    "initiated",
    "ringing",
    "in-progress",
    "completed",
    "failed",
    "no-answer",
    "busy",
    "unknown",
]
NOTIFICATION_TYPES = [
    "booking_created",
    "booking_accepted",
    "booking_rejected",
    "booking_countered",
    "booking_completed",
    "booking_cancelled",
    "new_message",
]

Role = Literal["customer", "worker", "admin", "proxy"]
Channel = Literal["smartphone", "basic_phone", "proxy_managed"]
Language = Literal["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali"]
WeekDay = Literal["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
Shift = Literal["morning", "afternoon", "evening", "full_day", "flexible"]
VerificationStatus = Literal["pending", "verified", "rejected"]
ActivationStatus = Literal["active", "inactive"]

PHONE_RE = re.compile(r"^(\+91|0)?[6-9]\d{9}$")
PINCODE_RE = re.compile(r"^\d{6}$")
# Permissive format check only (no deliverability/reserved-TLD checks like pydantic's EmailStr
# does) — mirrors the original zod `.email()` validator, which also accepts .test/.local etc.
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize_email(v: str) -> str:
    v = (v or "").strip().lower()
    if not EMAIL_RE.match(v):
        raise ValueError("Enter a valid email address")
    return v


def normalize_phone(v: str) -> str:
    v = re.sub(r"[\s-]", "", (v or "").strip())
    if not PHONE_RE.match(v):
        raise ValueError("Enter a valid 10-digit Indian mobile number")
    return f"+91{v[-10:]}"


def normalize_pincode(v: str) -> str:
    v = (v or "").strip()
    if v and not PINCODE_RE.match(v):
        raise ValueError("Pincode must be 6 digits")
    return v
