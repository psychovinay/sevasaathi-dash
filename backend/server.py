"""FastAPI bootstrap. Entry point for `uvicorn server:app` (production + this pod's supervisor).

Mirrors the previous Express app.js/server.js/routes/index.js: every route lives on
api_router (prefix /api), CORS is read from CORS_ORIGINS, and service categories are
idempotently upserted at startup (previously done on Mongoose's first "connected" event).
"""
from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.routing import APIRouter
from pymongo.errors import DuplicateKeyError
from starlette.exceptions import HTTPException as StarletteHTTPException

from lib.db import db, ensure_indexes, start_ping_loop
from lib.errors import AppError, error_body
from routers import admin, auth, bookings, health, notifications, proxy, service_categories, twilio_webhooks, users, workers

app = FastAPI(title="SevaSaathi API")

cors_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if "*" in cors_origins else cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"success": True, "data": {"message": "SevaSaathi API"}}


api_router.include_router(health.router)
api_router.include_router(service_categories.router, prefix="/service-categories")
api_router.include_router(auth.router, prefix="/auth")
api_router.include_router(workers.router, prefix="/workers")
api_router.include_router(admin.router, prefix="/admin")
api_router.include_router(bookings.router, prefix="/bookings")
api_router.include_router(twilio_webhooks.router, prefix="/webhooks/twilio")
api_router.include_router(notifications.router, prefix="/notifications")
api_router.include_router(proxy.router, prefix="/proxy")
api_router.include_router(users.router, prefix="/users")


# ---- centralised error handling: every error leaves the same { success:false, error } shape ----
@app.exception_handler(AppError)
async def app_error_handler(_request: Request, exc: AppError):
    return JSONResponse(status_code=exc.status_code, content=error_body(exc.message, exc.status_code, exc.details))


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_request: Request, exc: RequestValidationError):
    details = [{"field": ".".join(str(p) for p in e["loc"][1:]), "message": e["msg"]} for e in exc.errors()]
    message = details[0]["message"] if details else "Validation failed"
    return JSONResponse(status_code=422, content=error_body(message, 422, details))


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(_request: Request, exc: StarletteHTTPException):
    message = exc.detail if isinstance(exc.detail, str) else "Error"
    return JSONResponse(status_code=exc.status_code, content=error_body(message, exc.status_code))


@app.exception_handler(DuplicateKeyError)
async def duplicate_key_handler(_request: Request, _exc: DuplicateKeyError):
    return JSONResponse(status_code=409, content=error_body("This value is already in use", 409))


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    print(f"[error] {exc}")
    return JSONResponse(status_code=500, content=error_body("Internal server error", 500))


SERVICE_CATEGORIES = [
    {"slug": "maid-services", "name": "Maid Services", "description": "Daily cleaning, dishwashing, cooking help and elder assistance", "icon": "maid", "color": "purple", "sortOrder": 1},
    {"slug": "cleaning", "name": "Cleaning", "description": "Deep cleaning for kitchens, bathrooms and sofas", "icon": "cleaning", "color": "blue", "sortOrder": 2},
    {"slug": "plumbing", "name": "Plumbing", "description": "Leak repairs, tap fittings, pipe and drain unclogging", "icon": "plumbing", "color": "sky", "sortOrder": 3},
    {"slug": "electrical", "name": "Electrical", "description": "Switchboards, wiring, fan and appliance installation", "icon": "electrical", "color": "amber", "sortOrder": 4},
    {"slug": "carpentry", "name": "Carpentry", "description": "Furniture repair, door locks and modular fittings", "icon": "carpentry", "color": "orange", "sortOrder": 5},
    {"slug": "painting", "name": "Painting", "description": "Interior and exterior painting, touch-ups and waterproofing", "icon": "painting", "color": "indigo", "sortOrder": 6},
]


async def seed_service_categories() -> None:
    from datetime import datetime

    for cat in SERVICE_CATEGORIES:
        existing = await db.servicecategories.find_one({"slug": cat["slug"]})
        if not existing:
            now = datetime.utcnow()
            await db.servicecategories.insert_one({**cat, "isActive": True, "createdAt": now, "updatedAt": now})


@app.on_event("startup")
async def on_startup() -> None:
    await ensure_indexes()
    try:
        await seed_service_categories()
    except Exception as exc:  # noqa: BLE001 - never block startup on a seed hiccup
        print(f"[seed] service categories failed: {exc}")
    try:
        from seed import clean_and_seed
        await clean_and_seed()
    except Exception as exc:  # noqa: BLE001
        print(f"[seed] initial account seeding failed: {exc}")
    start_ping_loop()


app.include_router(api_router)
