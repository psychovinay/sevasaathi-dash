from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from lib.auth import require_db
from lib.db import db_status

router = APIRouter(dependencies=[Depends(require_db)], tags=["health"])


@router.get("/health")
async def get_health():
    database = await db_status()
    return {
        "success": True,
        "data": {
            "status": "ok" if database["state"] == "connected" else "degraded",
            "service": "sevasaathi-api",
            "version": "0.1.0",
            "database": database,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    }
