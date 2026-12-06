"""/api/notifications/* — mirrors backend/src/controllers/notification.controller.js."""
from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends
from pymongo import ReturnDocument

from lib.auth import get_current_user, require_db
from lib.db import db
from lib.errors import AppError
from lib.serialize import is_oid, to_oid
from lib.serializers import serialize_notification

router = APIRouter(dependencies=[Depends(require_db), Depends(get_current_user)], tags=["notifications"])


@router.get("")
async def list_notifications(page: int = 1, limit: int = 20, user: dict = Depends(get_current_user)):
    uid = user["_id"]
    if isinstance(uid, str):
        uid = to_oid(uid)
    user_filter = {"$or": [{"user": uid}, {"user": str(uid)}]}

    page = max(1, page)
    limit = min(50, max(1, limit))
    items = await db.notifications.find(user_filter).sort("createdAt", -1).skip((page - 1) * limit).limit(limit).to_list(length=limit)
    total = await db.notifications.count_documents(user_filter)
    unread = await db.notifications.count_documents({**user_filter, "read": False})
    return {"success": True, "data": {"items": [serialize_notification(n) for n in items], "total": total, "page": page, "limit": limit, "unread": unread}}


@router.patch("/read-all")
async def mark_all_read(user: dict = Depends(get_current_user)):
    uid = user["_id"]
    if isinstance(uid, str):
        uid = to_oid(uid)
    await db.notifications.update_many({"$or": [{"user": uid}, {"user": str(uid)}]}, {"$set": {"read": True, "updatedAt": datetime.utcnow()}})
    return {"success": True, "data": {"ok": True}}


@router.patch("/{notif_id}/read")
async def mark_read(notif_id: str, user: dict = Depends(get_current_user)):
    if not is_oid(notif_id):
        raise AppError("Notification not found", 404)
    notif = await db.notifications.find_one_and_update(
        {"_id": to_oid(notif_id), "user": user["_id"]}, {"$set": {"read": True, "updatedAt": datetime.utcnow()}}, return_document=ReturnDocument.AFTER
    )
    if not notif:
        raise AppError("Notification not found", 404)
    return {"success": True, "data": serialize_notification(notif)}
