"""Cross-resource existence/uniqueness guards — mirrors the small helpers at the top of
backend/src/controllers/auth.controller.js that every controller imported from there."""
from __future__ import annotations

from lib.db import db
from lib.errors import AppError


async def assert_category(slug: str) -> None:
    exists = await db.servicecategories.find_one({"slug": slug, "isActive": True})
    if not exists:
        raise AppError("Unknown service category", 422, [{"field": "serviceCategory", "message": "Unknown service category"}])


async def assert_phone_free(phone: str) -> None:
    if await db.workerprofiles.find_one({"phone": phone}):
        raise AppError("A worker with this mobile number already exists", 409, [{"field": "phone", "message": "Mobile number already registered"}])


async def assert_email_free(email: str) -> None:
    if await db.users.find_one({"email": email}):
        raise AppError("An account with this email already exists", 409, [{"field": "email", "message": "Email already registered"}])


def assert_activation_allowed(verification_status: str, activation_status: str) -> None:
    if activation_status == "active" and verification_status != "verified":
        raise AppError("Only verified workers can be activated", 422, [{"field": "activationStatus", "message": "Verify the worker first"}])
