"""JSON-safe serialization helpers — the Python equivalent of each Mongoose toJSON transform.

Mongo stores aware-UTC instants but motor hands back NAIVE datetimes (a documented trap):
normalise on read with `iso()` so every timestamp serialises with a "+00:00" offset and
JavaScript's `new Date(...)` on the frontend parses it as UTC, not local time.
"""
from __future__ import annotations

from datetime import datetime, timezone

from bson import ObjectId


def iso(dt) -> str | None:
    if dt is None:
        return None
    if isinstance(dt, datetime):
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.isoformat()
    return dt


def oid_str(value) -> str | None:
    if value is None:
        return None
    return str(value)


def is_oid(value: str) -> bool:
    return bool(value) and ObjectId.is_valid(value)


def to_oid(value: str) -> ObjectId | None:
    return ObjectId(value) if is_oid(value) else None
