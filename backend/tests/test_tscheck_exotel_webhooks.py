"""Criterion: Exotel webhooks are protected by a shared-secret query token and, when valid,
correctly apply the worker's DTMF decision (digit 1=accept, 2=reject) to the referenced booking."""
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


def _get_basic_phone_worker_id(client):
    r = client.get("/workers/search", params={"serviceCategory": "electrical", "area": "Kalyan East"})
    workers = [w for w in r.json()["data"] if w.get("channel") == "basic_phone"]
    assert workers
    return workers[0]["id"]


def _create_booking(customer_client, worker_id, notes):
    r = customer_client.post("/bookings", json={
        "workerId": worker_id,
        "serviceCategory": "electrical",
        "area": "Kalyan East",
        "notes": notes,
        "offeredPrice": 150,
    })
    assert r.status_code in (200, 201), r.text
    b = r.json()["data"]
    return b["id"] if "id" in b else b.get("_id")


def test_webhooks_reject_missing_or_wrong_token():
    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        r1 = anon.post("/webhooks/exotel/status")
        assert r1.status_code == 403, r1.text
        r2 = anon.post("/webhooks/exotel/ivr")
        assert r2.status_code == 403, r2.text
        r3 = anon.post("/webhooks/exotel/status", params={"token": "definitely-wrong-token"})
        assert r3.status_code == 403, r3.text
        r4 = anon.post("/webhooks/exotel/ivr", params={"token": "definitely-wrong-token"})
        assert r4.status_code == 403, r4.text
    finally:
        anon.close()


def test_ivr_webhook_digit_1_accepts_booking(customer_client):
    worker_id = _get_basic_phone_worker_id(customer_client)
    booking_id = _create_booking(customer_client, worker_id, f"tscheck-exotel-ivr-accept-{int(time.time())}")
    token = _read_webhook_token()

    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        custom_field = f'{{"bookingId":"{booking_id}","workerId":"{worker_id}"}}'
        r = anon.post(
            "/webhooks/exotel/ivr",
            params={"token": token},
            data={"digits": "1", "CallSid": f"tscheck-callsid-{booking_id}", "CustomField": custom_field},
        )
        assert r.status_code == 200, r.text
    finally:
        anon.close()

    r2 = customer_client.get("/bookings/me")
    mine = r2.json()["data"]
    found = next((b for b in mine if (b.get("id") or b.get("_id")) == booking_id), None)
    assert found is not None
    assert found["status"] == "accepted", found


def test_ivr_webhook_digit_2_rejects_booking(customer_client):
    worker_id = _get_basic_phone_worker_id(customer_client)
    booking_id = _create_booking(customer_client, worker_id, f"tscheck-exotel-ivr-reject-{int(time.time())}")
    token = _read_webhook_token()

    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        custom_field = f'{{"bookingId":"{booking_id}","workerId":"{worker_id}"}}'
        r = anon.post(
            "/webhooks/exotel/ivr",
            params={"token": token},
            data={"digits": "2", "CallSid": f"tscheck-callsid-{booking_id}", "CustomField": custom_field},
        )
        assert r.status_code == 200, r.text
    finally:
        anon.close()

    r2 = customer_client.get("/bookings/me")
    mine = r2.json()["data"]
    found = next((b for b in mine if (b.get("id") or b.get("_id")) == booking_id), None)
    assert found is not None
    assert found["status"] == "rejected", found
