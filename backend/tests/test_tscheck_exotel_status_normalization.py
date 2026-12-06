"""Criterion: Exotel status webhook never crashes and normalizes unknown statuses.
POST /api/webhooks/exotel/status with the correct token and an arbitrary Status value returns
200 immediately (never throws), and the underlying CallLog ends up normalized rather than raw."""
import os
import re
import time

import httpx

BASE_URL = "http://localhost:8001/api"
ENV_PATH = os.path.join(os.path.dirname(__file__), "..", ".env")


def _read_webhook_token():
    with open(ENV_PATH) as f:
        content = f.read()
    m = re.search(r"^EXOTEL_WEBHOOK_TOKEN=(.+)$", content, re.MULTILINE)
    assert m, "EXOTEL_WEBHOOK_TOKEN not set in backend/.env"
    return m.group(1).strip()


def test_status_webhook_rejects_wrong_or_missing_token_on_both_endpoints():
    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        assert anon.post("/webhooks/exotel/status").status_code == 403
        assert anon.post("/webhooks/exotel/status", params={"token": "wrong"}).status_code == 403
        assert anon.post("/webhooks/exotel/ivr").status_code == 403
        assert anon.post("/webhooks/exotel/ivr", params={"token": "wrong"}).status_code == 403
    finally:
        anon.close()


def test_status_webhook_with_unrecognized_status_returns_200_and_normalizes(admin_client):
    token = _read_webhook_token()
    call_sid = f"tscheck-status-weird-{int(time.time())}"
    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        r = anon.post(
            "/webhooks/exotel/status",
            params={"token": token},
            data={"CallSid": call_sid, "Status": "some-weird-status"},
        )
        assert r.status_code == 200, r.text
    finally:
        anon.close()

    # Verify via admin calls listing that the CallLog ended up normalized to "unknown",
    # not the raw "some-weird-status" value, and the webhook never threw.
    found = None
    for attempt in range(5):
        r2 = admin_client.get("/admin/calls", params={"page": 1, "limit": 50})
        assert r2.status_code == 200, r2.text
        items = r2.json()["data"]["items"]
        found = next((c for c in items if c.get("callSid") == call_sid), None)
        if found:
            break
        time.sleep(0.3)
    assert found is not None, "CallLog for the weird-status webhook never appeared"
    assert found["status"] == "unknown", found


def test_status_webhook_with_known_alias_status_normalizes_to_in_progress(admin_client):
    token = _read_webhook_token()
    call_sid = f"tscheck-status-answered-{int(time.time())}"
    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        r = anon.post(
            "/webhooks/exotel/status",
            params={"token": token},
            data={"CallSid": call_sid, "Status": "answered"},
        )
        assert r.status_code == 200, r.text
    finally:
        anon.close()

    found = None
    for attempt in range(5):
        r2 = admin_client.get("/admin/calls", params={"page": 1, "limit": 50})
        items = r2.json()["data"]["items"]
        found = next((c for c in items if c.get("callSid") == call_sid), None)
        if found:
            break
        time.sleep(0.3)
    assert found is not None, "CallLog for the 'answered' webhook never appeared"
    assert found["status"] == "in-progress", found
