"""Emergent Managed Email — "push" alert for in-app notifications. Degrades to a silent
no-op (logged once) when EMERGENT_EMAIL_KEY isn't provisioned; never fakes a send.
"""
from __future__ import annotations

import os
import re

import httpx

EMAIL_BASE_URL = "https://integrations.emergentagent.com"
_warned_missing_key = False

CRED_ASK_PHRASES = [
    "reply with your password",
    "send your password",
    "cvv",
    "seed phrase",
    "recovery phrase",
    "confirm your card",
]


def is_email_configured() -> bool:
    return bool(os.environ.get("EMERGENT_EMAIL_KEY"))


def _assert_safe_email(subject: str, html: str) -> None:
    lower = f"{subject}\n{html}".lower()
    if re.search(r"<\s*(form|input|textarea|select)\b", html, re.IGNORECASE):
        raise ValueError("No forms/inputs allowed in email")
    for phrase in CRED_ASK_PHRASES:
        if phrase in lower:
            raise ValueError(f'Email asks for credentials: "{phrase}"')
    for url in re.findall(r'(?:href|src)\s*=\s*["\']([^"\']+)["\']', html, re.IGNORECASE):
        if re.match(r"^(mailto:|tel:|cid:|#)", url, re.IGNORECASE):
            continue
        if not re.match(r"^https://", url, re.IGNORECASE):
            raise ValueError(f"Email links must be absolute https: {url}")


async def send_email(to: str, subject: str, html: str, reply_to: str | None = None) -> str | None:
    global _warned_missing_key
    if not is_email_configured():
        if not _warned_missing_key:
            print("[email] EMERGENT_EMAIL_KEY not set — skipping email send (in-app notification still created).")
            _warned_missing_key = True
        return None
    try:
        _assert_safe_email(subject, html)
        payload = {"to": [to], "subject": subject, "html": html, "from_name": os.environ.get("EMAIL_FROM_NAME", "SevaSaathi")}
        if reply_to:
            payload["contact_email"] = reply_to
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{EMAIL_BASE_URL}/api/v1/email/send",
                json=payload,
                headers={"X-Email-Key": os.environ["EMERGENT_EMAIL_KEY"]},
            )
        data = resp.json() if resp.content else {}
        return data.get("id")
    except Exception as exc:  # noqa: BLE001 - never break the caller
        print(f"[email] send failed: {exc}")
        return None


def notification_email_html(name: str, title: str, body: str) -> str:
    brand = os.environ.get("EMAIL_FROM_NAME", "SevaSaathi")

    def esc(s: str) -> str:
        return (
            str(s)
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace('"', "&quot;")
            .replace("'", "&#39;")
        )

    body_row = f'<tr><td style="font-size:14px;color:#475569;padding-bottom:12px">{esc(body)}</td></tr>' if body else ""
    return (
        '<table role="presentation" width="100%" style="background:#f8fafc;padding:24px 0">'
        "<tr><td align=\"center\">"
        '<table role="presentation" width="480" style="background:#ffffff;border-radius:12px;padding:28px;font-family:Arial,sans-serif;color:#0f172a">'
        f'<tr><td style="font-size:18px;font-weight:700;color:#1d4ed8;padding-bottom:12px">{brand}</td></tr>'
        f'<tr><td style="font-size:15px;color:#334155;padding-bottom:4px">Hi {esc(name)},</td></tr>'
        f'<tr><td style="font-size:16px;font-weight:600;padding:8px 0">{esc(title)}</td></tr>'
        f"{body_row}"
        f'<tr><td style="font-size:12px;color:#94a3b8;padding-top:16px;border-top:1px solid #e2e8f0">Sent by {brand}. We never ask for your password or payment details by email.</td></tr>'
        "</table></td></tr></table>"
    )
