"""Criterion: Customer can book a smartphone worker; create -> cancel flow (pending/accepted cancellable)."""
import httpx

BASE_URL = "http://localhost:8001/api"


def _get_worker_profile_id(worker_client):
    # Use the worker's own profile (not a phone-filtered search match) to avoid picking the
    # wrong worker row when duplicate-phone seed rows exist.
    r = worker_client.get("/workers/me/profile")
    assert r.status_code == 200, r.text
    return r.json()["data"]["id"]


def test_create_booking_and_cancel(customer_client, worker_client):
    worker_id = _get_worker_profile_id(worker_client)
    payload = {
        "workerId": worker_id,
        "serviceCategory": "plumbing",
        "area": "Kalyan East",
        "notes": "tscheck-booking-cancel test fixture",
        "offeredPrice": 300,
    }
    r = customer_client.post("/bookings", json=payload)
    assert r.status_code in (200, 201), r.text
    booking = r.json()["data"]
    booking_id = booking["id"] if "id" in booking else booking.get("_id")
    assert booking["status"] == "pending"

    # Confirm it shows up in customer's own bookings
    r2 = customer_client.get("/bookings/me")
    assert r2.status_code == 200, r2.text
    mine = r2.json()["data"]
    assert any((b.get("id") or b.get("_id")) == booking_id for b in mine)

    # Cancel it (pending -> cancellable)
    r3 = customer_client.patch(f"/bookings/{booking_id}/cancel")
    assert r3.status_code == 200, r3.text
    assert r3.json()["data"]["status"] == "cancelled"


def test_create_booking_rejected_for_nonverified_or_bad_worker(customer_client):
    # Booking a bogus worker id should fail (400) per spec: worker not verified+active -> 400
    payload = {
        "workerId": "000000000000000000000000",
        "serviceCategory": "plumbing",
        "area": "Kalyan East",
        "notes": "tscheck-booking-bad-worker",
        "offeredPrice": 100,
    }
    r = customer_client.post("/bookings", json=payload)
    assert r.status_code in (400, 404), r.text


def test_create_booking_requires_auth():
    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        r = anon.post("/bookings", json={
            "workerId": "000000000000000000000000",
            "serviceCategory": "plumbing",
            "area": "Kalyan East",
        })
        assert r.status_code == 401, r.text
    finally:
        anon.close()
