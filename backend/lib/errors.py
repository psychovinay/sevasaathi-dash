"""Operational error type + the exception handlers server.py registers on `app`.

Every error leaves the API in the same JSON shape the frontend's ApiError expects:
  { "success": false, "error": { "message", "status", "details"? } }
"""
from __future__ import annotations

import os


class AppError(Exception):
    def __init__(self, message: str, status_code: int = 500, details: list[dict] | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.details = details


def error_body(message: str, status: int, details: list[dict] | None = None) -> dict:
    body = {"success": False, "error": {"message": message, "status": status}}
    if details:
        body["error"]["details"] = details
    return body


IS_PROD = os.environ.get("NODE_ENV") == "production" or os.environ.get("ENVIRONMENT") == "production"
