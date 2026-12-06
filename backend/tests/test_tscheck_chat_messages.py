"""Criterion: per-booking chat works and is private to the two parties.
Messages sent by either party of a booking are visible to both; a third party (admin, or a
different customer) gets 403/404 when calling GET /api/bookings/:id/messages."""
import time

import httpx

BASE_URL = "http://localhost:8001/api"


def _get_worker1_profile_id(worker_client):
    r = worker_client.get("/workers/me/profile")
    assert r.status_code == 200, r.text
    profile = r.json()["data"]
    return profile["id"] if "id" in profile else profile["_id"]


def _create_booking(customer_client, worker_id, notes):
    r = customer_client.post("/bookings", json={
        "workerId": worker_id,
        "serviceCategory": "plumbing",
        "area": "Kalyan East",
        "notes": notes,
        "offeredPrice": 300,
    })
    assert r.status_code in (200, 201), r.text
    b = r.json()["data"]
    return b["id"] if "id" in b else b.get("_id")


def test_messages_visible_to_both_parties(worker_client, customer_client):
    worker_id = _get_worker1_profile_id(worker_client)
    booking_id = _create_booking(customer_client, worker_id, f"tscheck-chat-{int(time.time())}")

    cust_text = f"tscheck-chat-customer-says-hi-{int(time.time())}"
    r = customer_client.post(f"/bookings/{booking_id}/messages", json={"text": cust_text})
    assert r.status_code == 201, r.text
    assert r.json()["data"]["text"] == cust_text

    worker_text = f"tscheck-chat-worker-replies-{int(time.time())}"
    r2 = worker_client.post(f"/bookings/{booking_id}/messages", json={"text": worker_text})
    assert r2.status_code == 201, r2.text

    # Worker sees both messages.
    rw = worker_client.get(f"/bookings/{booking_id}/messages")
    assert rw.status_code == 200, rw.text
    texts_w = [m["text"] for m in rw.json()["data"]]
    assert cust_text in texts_w and worker_text in texts_w

    # Customer sees both messages too.
    rc = customer_client.get(f"/bookings/{booking_id}/messages")
    assert rc.status_code == 200, rc.text
    texts_c = [m["text"] for m in rc.json()["data"]]
    assert cust_text in texts_c and worker_text in texts_c


def test_messages_forbidden_for_non_party(worker_client, customer_client, admin_client):
    worker_id = _get_worker1_profile_id(worker_client)
    booking_id = _create_booking(customer_client, worker_id, f"tscheck-chat-priv-{int(time.time())}")
    customer_client.post(f"/bookings/{booking_id}/messages", json={"text": "tscheck-private-message"})

    # Admin is not a party to this booking.
    r = admin_client.get(f"/bookings/{booking_id}/messages")
    assert r.status_code in (403, 404), r.text

    r2 = admin_client.post(f"/bookings/{booking_id}/messages", json={"text": "should-not-work"})
    assert r2.status_code in (403, 404), r2.text
