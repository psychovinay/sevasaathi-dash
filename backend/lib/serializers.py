"""Non-booking serializers — one function per collection's old Mongoose toJSON transform."""
from __future__ import annotations

from lib.serialize import iso


def serialize_user(doc: dict) -> dict:
    u = dict(doc)
    loc = u.get("location") or {}
    out = {
        "id": str(u["_id"]),
        "name": u.get("name", ""),
        "email": u.get("email", ""),
        "phone": u.get("phone", ""),
        "role": u["role"],
        "relationship": u.get("relationship", ""),
        "organization": u.get("organization", ""),
        "authProviders": u.get("authProviders", []),
        "picture": u.get("picture", ""),
        "location": {
            "area": loc.get("area", ""),
            "latitude": loc.get("latitude"),
            "longitude": loc.get("longitude"),
        },
        "isActive": u.get("isActive", True),
        "createdAt": iso(u.get("createdAt")),
        "updatedAt": iso(u.get("updatedAt")),
    }
    if u.get("lastLoginAt"):
        out["lastLoginAt"] = iso(u["lastLoginAt"])
    return out


def serialize_worker_profile(doc: dict) -> dict:
    w = dict(doc)
    out = {
        "id": str(w.pop("_id")),
        "user": str(w["user"]) if w.get("user") else None,
        "channel": w.get("channel"),
        "fullName": w.get("fullName"),
        "phone": w.get("phone"),
        "skills": w.get("skills", []),
        "serviceCategory": w.get("serviceCategory"),
        "experienceYears": w.get("experienceYears", 0),
        "location": w.get("location", {}),
        "preferredLanguage": w.get("preferredLanguage"),
        "availability": w.get("availability", {"days": [], "shift": "flexible"}),
        "isOnline": w.get("isOnline", True),
        "ivrEnabled": w.get("ivrEnabled", False),
        "verificationStatus": w.get("verificationStatus", "pending"),
        "activationStatus": w.get("activationStatus", "inactive"),
        "registeredBy": w.get("registeredBy"),
        "registeredByAdmin": str(w["registeredByAdmin"]) if w.get("registeredByAdmin") else None,
        "managedByProxy": str(w["managedByProxy"]) if w.get("managedByProxy") else None,
        "verifiedAt": iso(w.get("verifiedAt")),
        "createdAt": iso(w.get("createdAt")),
        "updatedAt": iso(w.get("updatedAt")),
    }
    return out


def serialize_worker_search(doc: dict, stats: dict, picture_map: dict) -> dict:
    uid = str(doc["user"]) if doc.get("user") else None
    w = serialize_worker_profile(doc)
    w["picture"] = picture_map.get(uid) if uid else None
    rs = stats.get(w["id"])
    w["ratingAvg"] = rs["ratingAvg"] if rs else None
    w["ratingCount"] = rs["ratingCount"] if rs else 0
    return w


def serialize_call_log(doc: dict) -> dict:
    c = dict(doc)
    return {
        "id": str(c["_id"]),
        "callSid": c.get("callSid"),
        "booking": str(c["booking"]) if c.get("booking") else None,
        "worker": str(c["worker"]) if c.get("worker") else None,
        "direction": c.get("direction"),
        "purpose": c.get("purpose"),
        "fromPhone": c.get("fromPhone", ""),
        "toPhone": c.get("toPhone", ""),
        "digits": c.get("digits", ""),
        "status": c.get("status", "queued"),
        "durationSeconds": c.get("durationSeconds"),
        "recordingUrl": c.get("recordingUrl"),
        "failureReason": c.get("failureReason", ""),
        "createdAt": iso(c.get("createdAt")),
        "updatedAt": iso(c.get("updatedAt")),
    }


def serialize_message(doc: dict) -> dict:
    m = dict(doc)
    return {
        "id": str(m["_id"]),
        "booking": str(m["booking"]),
        "by": m.get("by"),
        "text": m.get("text", ""),
        "createdAt": iso(m.get("createdAt")),
        "updatedAt": iso(m.get("updatedAt")),
    }


def serialize_notification(doc: dict) -> dict:
    n = dict(doc)
    return {
        "id": str(n["_id"]),
        "user": str(n["user"]),
        "type": n.get("type"),
        "title": n.get("title", ""),
        "body": n.get("body", ""),
        "booking": str(n["booking"]) if n.get("booking") else None,
        "read": n.get("read", False),
        "createdAt": iso(n.get("createdAt")),
        "updatedAt": iso(n.get("updatedAt")),
    }


def serialize_service_category(doc: dict) -> dict:
    s = dict(doc)
    return {
        "id": str(s["_id"]),
        "slug": s.get("slug"),
        "name": s.get("name"),
        "description": s.get("description", ""),
        "icon": s.get("icon"),
        "color": s.get("color", "blue"),
        "sortOrder": s.get("sortOrder", 0),
        "isActive": s.get("isActive", True),
        "createdAt": iso(s.get("createdAt")),
        "updatedAt": iso(s.get("updatedAt")),
    }
