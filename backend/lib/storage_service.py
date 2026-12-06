"""Emergent Managed Object Storage — used for worker/customer profile photos.
Degrades gracefully (never a fake "uploaded") when EMERGENT_LLM_KEY isn't configured.
"""
from __future__ import annotations

import os

import httpx

STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = f"{STORAGE_BASE.rstrip('/')}/objstore/api/v1/storage"
APP_PREFIX = "sevasaathi"

_storage_key: str | None = None


async def _init_storage(force: bool = False) -> str | None:
    global _storage_key
    emergent_key = os.environ.get("EMERGENT_LLM_KEY")
    if not emergent_key:
        return None
    if _storage_key and not force:
        return _storage_key
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(f"{STORAGE_URL}/init", json={"emergent_key": emergent_key})
        resp.raise_for_status()
        _storage_key = resp.json()["storage_key"]
    return _storage_key


def is_storage_configured() -> bool:
    return bool(os.environ.get("EMERGENT_LLM_KEY"))


async def put_object(relative_path: str, data: bytes, content_type: str) -> dict:
    key = await _init_storage()
    if not key:
        return {"skipped": True, "reason": "Object storage is not configured (EMERGENT_LLM_KEY missing)"}
    path = f"{APP_PREFIX}/{relative_path}"
    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.put(f"{STORAGE_URL}/objects/{path}", content=data, headers={"X-Storage-Key": key, "Content-Type": content_type})
        resp.raise_for_status()
        return resp.json()


async def get_object(path: str) -> tuple[bytes, str]:
    key = await _init_storage()
    if not key:
        raise RuntimeError("Object storage is not configured")
    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": key})
        resp.raise_for_status()
        return resp.content, resp.headers.get("content-type", "application/octet-stream")
