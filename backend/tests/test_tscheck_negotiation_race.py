"""Criterion: negotiation accept/counter race no longer possible — once a booking is
accepted/rejected, a subsequent counter attempt returns 409 rather than silently applying."""
import time

import httpx

BASE_URL = "http://localhost:8001/api"


def _get_worker1_profile_id(worker_client):
    r = worker_client.get("/workers/me/profile")
    assert r.status_code == 200, r.text
    profile = r.json()["data"]
    return profile["id"] if "id" in profile else profile["_id"]


def _create_booking(customer_client, worker_id, notes, price=300):
    r = customer_client.post("/bookings", json={
        "workerId": worker_id,
        "serviceCategory": "plumbing",
        "area": "Kalyan East",
        "notes": notes,
        "offeredPrice": price,
    })
    assert r.status_code in (200, 201), r.text
    b = r.json()["data"]
    return b["id"] if "id" in b else b.get("_id")


def test_counter_after_accept_is_rejected_with_409(worker_client, customer_client):
    worker_id = _get_worker1_profile_id(worker_client)
    booking_id = _create_booking(customer_client, worker_id, f"tscheck-negrace-accept-{int(time.time())}")

    # Worker accepts directly via PATCH /status.
    r = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r.status_code == 200, r.text
    assert r.json()["data"]["status"] == "accepted"

    # A counter attempt on the now-accepted booking must be rejected atomically, not applied.
    r2 = worker_client.post(f"/bookings/{booking_id}/counter", json={"price": 999})
    assert r2.status_code == 409, r2.text

    # Booking must still be accepted, not clobbered back to negotiating.
    r3 = worker_client.get("/bookings/worker")
    mine = r3.json()["data"]
    found = next((b for b in mine if (b.get("id") or b.get("_id")) == booking_id), None)
    assert found is not None
    assert found["status"] == "accepted", found


def test_counter_after_reject_via_respond_is_rejected_with_409(worker_client, customer_client):
    worker_id = _get_worker1_profile_id(worker_client)
    booking_id = _create_booking(customer_client, worker_id, f"tscheck-negrace-reject-{int(time.time())}")

    # Worker counters first so lastOfferBy=worker, enabling customer /respond.
    r = worker_client.post(f"/bookings/{booking_id}/counter", json={"price": 400})
    assert r.status_code == 200, r.text

    # Customer rejects the counter.
    r2 = customer_client.post(f"/bookings/{booking_id}/respond", json={"action": "reject"})
    assert r2.status_code == 200, r2.text
    assert r2.json()["data"]["status"] == "rejected"

    # Worker tries to counter again on the now-rejected booking -> must be 409, not applied.
    r3 = worker_client.post(f"/bookings/{booking_id}/counter", json={"price": 350})
    assert r3.status_code == 409, r3.text

    r4 = worker_client.get("/bookings/worker")
    mine = r4.json()["data"]
    found = next((b for b in mine if (b.get("id") or b.get("_id")) == booking_id), None)
    assert found is not None
    assert found["status"] == "rejected", found
