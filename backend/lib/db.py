"""Motor (async MongoDB) client + shared `db` handle.

Collection names and indexes mirror the previous Mongoose models exactly (same
pluralized lowercase names: users, workerprofiles, bookings, messages,
notifications, calllogs, servicecategories, sessions) so this backend reads
and writes the SAME data the Node/Express backend used — no data migration.

Connection target: MONGO_URL/DB_NAME (platform-injected in production) with
MONGODB_URI/MONGODB_DB_NAME and a local-mongo default as sandbox fallbacks.
"""
import asyncio
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

MONGO_URL = (
    os.environ.get("MONGO_URL")
    or os.environ.get("MONGODB_URI")
    or os.environ.get("MONGODB_FALLBACK_URI")
    or "mongodb://localhost:27017"
)
DB_NAME = os.environ.get("DB_NAME") or os.environ.get("MONGODB_DB_NAME") or "sevasaathi"

client = AsyncIOMotorClient(MONGO_URL, serverSelectionTimeoutMS=10_000)
db = client[DB_NAME]

INDEXES: dict[str, list[IndexModel]] = {
    "users": [
        IndexModel(
            [("email", ASCENDING)],
            name="email_unique",
            unique=True,
            partialFilterExpression={"email": {"$type": "string"}},
        ),
        IndexModel([("role", ASCENDING), ("createdAt", DESCENDING)], name="role_created"),
    ],
    "workerprofiles": [
        IndexModel([("phone", ASCENDING)], name="phone_unique", unique=True),
        IndexModel(
            [("user", ASCENDING)],
            name="user_unique",
            unique=True,
            partialFilterExpression={"user": {"$type": "objectId"}},
        ),
        IndexModel(
            [
                ("channel", ASCENDING),
                ("verificationStatus", ASCENDING),
                ("activationStatus", ASCENDING),
                ("createdAt", DESCENDING),
            ],
            name="channel_verification_activation_created",
        ),
        IndexModel([("serviceCategory", ASCENDING)], name="service_category"),
    ],
    "bookings": [
        IndexModel([("customer", ASCENDING), ("createdAt", DESCENDING)], name="customer_created"),
        IndexModel([("worker", ASCENDING), ("status", ASCENDING), ("createdAt", DESCENDING)], name="worker_status_created"),
    ],
    "messages": [
        IndexModel([("booking", ASCENDING), ("createdAt", ASCENDING)], name="booking_created"),
    ],
    "notifications": [
        IndexModel([("user", ASCENDING), ("createdAt", DESCENDING)], name="user_created"),
        IndexModel([("user", ASCENDING), ("read", ASCENDING)], name="user_read"),
    ],
    "calllogs": [
        IndexModel([("callSid", ASCENDING)], name="call_sid"),
        IndexModel([("worker", ASCENDING), ("createdAt", DESCENDING)], name="worker_created"),
        IndexModel([("booking", ASCENDING)], name="booking"),
        IndexModel([("status", ASCENDING), ("createdAt", DESCENDING)], name="status_created"),
    ],
    "servicecategories": [
        IndexModel([("slug", ASCENDING)], name="slug_unique", unique=True),
        IndexModel([("isActive", ASCENDING), ("sortOrder", ASCENDING)], name="active_sort"),
    ],
    "sessions": [
        IndexModel([("tokenHash", ASCENDING)], name="token_hash_unique", unique=True),
        IndexModel([("user", ASCENDING)], name="user"),
        IndexModel([("expiresAt", ASCENDING)], name="ttl", expireAfterSeconds=0),
    ],
    "proxyauthorizations": [
        IndexModel([("proxyUser", ASCENDING), ("worker", ASCENDING)], name="proxy_worker_unique", unique=True),
        IndexModel([("proxyUser", ASCENDING), ("status", ASCENDING)], name="proxy_status"),
        IndexModel([("worker", ASCENDING), ("status", ASCENDING)], name="worker_status"),
        IndexModel([("status", ASCENDING), ("createdAt", DESCENDING)], name="status_created"),
    ],
    "proxyactivitylogs": [
        IndexModel([("proxyUser", ASCENDING), ("createdAt", DESCENDING)], name="proxy_created"),
        IndexModel([("worker", ASCENDING), ("createdAt", DESCENDING)], name="worker_created"),
        IndexModel([("booking", ASCENDING)], name="booking"),
    ],
}


async def ensure_indexes() -> None:
    for coll, indexes in INDEXES.items():
        try:
            await db[coll].create_indexes(indexes)
        except Exception as exc:  # noqa: BLE001 - log and continue, never block startup
            print(f"[db] index ensure failed for {coll}: {exc}")


# ---- lightweight connectivity flag, refreshed periodically (never pinged per-request) ----
_state = {"connected": True}


async def _ping_loop() -> None:
    while True:
        try:
            await client.admin.command("ping")
            _state["connected"] = True
        except Exception:
            _state["connected"] = False
        await asyncio.sleep(10)


def start_ping_loop() -> asyncio.Task:
    return asyncio.create_task(_ping_loop())


def is_db_connected() -> bool:
    return _state["connected"]


async def db_status() -> dict:
    try:
        await client.admin.command("ping")
        connected = True
    except Exception:
        connected = False
    _state["connected"] = connected
    target = None
    if connected:
        target = "atlas" if ("mongodb.net" in MONGO_URL or MONGO_URL.startswith("mongodb+srv")) else "local"
    return {
        "state": "connected" if connected else "disconnected",
        "name": DB_NAME if connected else None,
        "configured": bool(os.environ.get("MONGO_URL") or os.environ.get("MONGODB_URI")),
        "target": target,
    }
