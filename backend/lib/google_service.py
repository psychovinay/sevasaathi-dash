"""Exchanges the one-time `session_id` from the Emergent Google redirect for the user's
verified Google identity. This is the only call to the Emergent auth API; never from the browser.
"""
from __future__ import annotations

import httpx

from lib.errors import AppError

SESSION_DATA_URL = "https://api.emergent.sh/auth/v1/env/oauth/session-data"


async def fetch_google_identity(session_id: str) -> dict:
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(SESSION_DATA_URL, headers={"X-Session-ID": session_id})
    except httpx.HTTPError:
        raise AppError("Google sign-in service is unreachable, try again", 502)
    if resp.status_code >= 400:
        raise AppError("Google sign-in expired or was already used. Please try again.", 401)
    data = resp.json()
    email = data.get("email")
    if not email:
        raise AppError("Google account has no email", 401)
    return {"email": str(email).lower(), "name": data.get("name") or email, "picture": data.get("picture") or ""}
