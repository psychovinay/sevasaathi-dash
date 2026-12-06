"""Fire-and-forget in-app notification + best-effort email alert — mirrors
backend's previous services/notification.service.js. A notification failure must never
break the booking/message flow that triggered it.
"""
from __future__ import annotations

from datetime import datetime

from lib.db import db
from lib.email_service import notification_email_html, send_email


async def notify(user_id, *, type: str, title: str, body: str = "", booking=None) -> None:
    # user_id is falsy for a basic-phone worker (no account to notify) — no-op then.
    if not user_id:
        return
    try:
        await db.notifications.insert_one(
            {
                "user": user_id,
                "type": type,
                "title": title,
                "body": body or "",
                "booking": booking,
                "read": False,
                "createdAt": datetime.utcnow(),
                "updatedAt": datetime.utcnow(),
            }
        )
    except Exception as exc:  # noqa: BLE001
        print(f"[notifications] failed to create notification: {exc}")
        return

    try:
        user = await db.users.find_one({"_id": user_id}, {"name": 1, "email": 1})
        if user and user.get("email"):
            await send_email(
                to=user["email"],
                subject=title,
                html=notification_email_html(user.get("name", ""), title, body),
            )
    except Exception as exc:  # noqa: BLE001
        print(f"[notifications] email alert failed: {exc}")
