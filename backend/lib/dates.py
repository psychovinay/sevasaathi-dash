"""Server-side "today" — the pod clock is UTC, never anchor dates with client-side math."""
from datetime import datetime, timezone


def today_iso(tz=None) -> str:
    now = datetime.now(tz or timezone.utc)
    return now.date().isoformat()


def utcnow() -> datetime:
    return datetime.utcnow()
