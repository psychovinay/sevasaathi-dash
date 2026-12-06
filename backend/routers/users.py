"""/api/users/* — public avatar serving. Mirrors backend/src/controllers/avatar.controller.js getAvatar."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Response

from lib.auth import require_db
from lib.db import db
from lib.errors import AppError
from lib.serialize import is_oid, to_oid
from lib.storage_service import get_object

router = APIRouter(dependencies=[Depends(require_db)], tags=["users"])


@router.get("/{user_id}/avatar")
async def get_avatar(user_id: str):
    if not is_oid(user_id):
        raise AppError("No photo", 404)
    user = await db.users.find_one({"_id": to_oid(user_id)}, {"avatarPath": 1})
    if not user or not user.get("avatarPath"):
        raise AppError("No photo", 404)
    try:
        data, content_type = await get_object(user["avatarPath"])
    except Exception:
        raise AppError("No photo", 404)
    return Response(content=data, media_type=content_type, headers={"Cache-Control": "public, max-age=3600"})
