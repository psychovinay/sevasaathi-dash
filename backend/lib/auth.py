"""Session cookie auth — FastAPI dependencies equivalent to middleware/auth.js.

Every check is server-side: the session row must exist and be unexpired, and the user
must still be active. req.user (Express) becomes the returned raw Mongo `users` document.
"""
from __future__ import annotations

from datetime import datetime, timedelta

from fastapi import Depends, Request, Response

from lib.db import db
from lib.errors import AppError
from lib.security import SESSION_COOKIE, SESSION_TTL_DAYS, hash_token, new_session_token

COOKIE_OPTS = dict(httponly=True, secure=True, samesite="lax", path="/")


def read_token(request: Request) -> str | None:
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        return token
    auth = request.headers.get("authorization", "")
    if auth.startswith("Bearer "):
        return auth[7:]
    return None


async def get_current_user(request: Request) -> dict:
    token = read_token(request)
    if not token:
        raise AppError("Not signed in", 401)
    session = await db.sessions.find_one({"tokenHash": hash_token(token)})
    if not session or session["expiresAt"] < datetime.utcnow():
        raise AppError("Session expired, please sign in again", 401)
    user = await db.users.find_one({"_id": session["user"]})
    if not user:
        raise AppError("Account not found", 401)
    if not user.get("isActive", True):
        raise AppError("This account has been deactivated", 403)
    return user


async def get_optional_user(request: Request) -> dict | None:
    try:
        return await get_current_user(request)
    except AppError as exc:
        if exc.status_code in (401, 403):
            return None
        raise


def require_role(*roles: str):
    async def dependency(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in roles:
            raise AppError("You do not have access to this resource", 403)
        return user

    return dependency


async def require_db() -> None:
    from lib.db import is_db_connected

    if not is_db_connected():
        raise AppError("Database is not connected", 503)


async def start_session(response: Response, request: Request, user_id) -> None:
    token = new_session_token()
    now = datetime.utcnow()
    await db.sessions.insert_one(
        {
            "tokenHash": hash_token(token),
            "user": user_id,
            "expiresAt": now + timedelta(days=SESSION_TTL_DAYS),
            "userAgent": (request.headers.get("user-agent") or "")[:200],
            "createdAt": now,
            "updatedAt": now,
        }
    )
    response.set_cookie(SESSION_COOKIE, token, max_age=SESSION_TTL_DAYS * 24 * 3600, **COOKIE_OPTS)


async def end_session(request: Request, response: Response) -> None:
    token = read_token(request)
    if token:
        await db.sessions.delete_one({"tokenHash": hash_token(token)})
    response.delete_cookie(SESSION_COOKIE, path="/")
