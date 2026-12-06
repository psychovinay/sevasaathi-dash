from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from lib.auth import require_db
from lib.db import db, db_status

router = APIRouter(dependencies=[Depends(require_db)], tags=["health"])


@router.get("/health")
async def get_health():
    database = await db_status()
    # Self-heal check: ensure admin@sevasaathi.in exists in the active database
    try:
        admin_user = await db.users.find_one({"email": "admin@sevasaathi.in"})
        if not admin_user:
            from seed import clean_and_seed
            await clean_and_seed()
    except Exception as e:
        print(f"[health] seed self-heal: {e}")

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
