"""Criterion: admin can view the IVR call log via GET /api/admin/calls, with pagination,
and the endpoint is gated to the admin role."""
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


def test_admin_lists_call_logs_with_pagination(admin_client):
    token = _read_webhook_token()
    call_sid = f"tscheck-admin-calls-{int(time.time())}"
    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        r = anon.post(
            "/webhooks/exotel/status",
            params={"token": token},
            data={"CallSid": call_sid, "Status": "completed", "ConversationDuration": "42"},
        )
        assert r.status_code == 200, r.text
    finally:
        anon.close()

    found = None
    for _ in range(5):
        r2 = admin_client.get("/admin/calls", params={"page": 1, "limit": 100})
        assert r2.status_code == 200, r2.text
        data = r2.json()["data"]
        assert "items" in data and "total" in data
        found = next((c for c in data["items"] if c.get("callSid") == call_sid), None)
        if found:
            break
        time.sleep(0.3)
    assert found is not None, "newly logged call missing from admin calls list"
    assert found["status"] == "completed"
    assert found["durationSeconds"] == 42

    # Pagination respected.
    r3 = admin_client.get("/admin/calls", params={"page": 1, "limit": 1})
    assert r3.status_code == 200
    body3 = r3.json()["data"]
    assert len(body3["items"]) == 1
    assert body3["limit"] == 1


def test_admin_calls_requires_admin_role(customer_client):
    r = customer_client.get("/admin/calls")
    assert r.status_code in (401, 403), r.text
