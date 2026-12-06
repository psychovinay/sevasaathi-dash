from fastapi import APIRouter, Depends

from lib.auth import require_db
from lib.db import db
from lib.errors import AppError
from lib.serializers import serialize_service_category

router = APIRouter(dependencies=[Depends(require_db)], tags=["service-categories"])


@router.get("")
async def list_service_categories():
    items = await db.servicecategories.find({"isActive": True}).sort("sortOrder", 1).to_list(length=None)
    return {"success": True, "data": [serialize_service_category(c) for c in items]}


@router.get("/{slug}")
async def get_service_category(slug: str):
    category = await db.servicecategories.find_one({"slug": slug.lower(), "isActive": True})
    if not category:
        raise AppError("Service category not found", 404)
    return {"success": True, "data": serialize_service_category(category)}
