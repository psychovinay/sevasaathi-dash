"""Criterion: Completed/cancelled/rejected bookings can't be re-cancelled or re-accepted."""


def _get_worker_profile_id(client):
    r = client.get("/workers/search", params={"serviceCategory": "plumbing", "area": "Kalyan East"})
    workers = [w for w in r.json()["data"] if w.get("phone") == "+919876543210"]
    assert workers, "seeded smartphone worker not found via search"
    return workers[0]["id"]


def _create_booking(customer_client, worker_id, notes, price=300):
    payload = {
        "workerId": worker_id,
        "serviceCategory": "plumbing",
        "area": "Kalyan East",
        "notes": notes,
        "offeredPrice": price,
    }
    r = customer_client.post("/bookings", json=payload)
    assert r.status_code in (200, 201), r.text
    b = r.json()["data"]
    return b["id"] if "id" in b else b.get("_id")


def test_completed_booking_cannot_be_cancelled_or_re_accepted(customer_client, worker_client):
    worker_id = _get_worker_profile_id(customer_client)
    booking_id = _create_booking(customer_client, worker_id, "tscheck-terminal-guard-completed")

    r1 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r1.status_code == 200, r1.text
    r2 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "completed"})
    assert r2.status_code == 200, r2.text
    assert r2.json()["data"]["status"] == "completed"

    # Customer cannot cancel a completed booking.
    r3 = customer_client.patch(f"/bookings/{booking_id}/cancel")
    assert r3.status_code == 400, r3.text

    # Worker cannot "accept" / "reject" / mark-complete-again a completed booking.
    r4 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r4.status_code == 409, r4.text
    r5 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "completed"})
    assert r5.status_code == 400, r5.text


def test_cancelled_booking_cannot_be_re_cancelled_or_accepted(customer_client, worker_client):
    worker_id = _get_worker_profile_id(customer_client)
    booking_id = _create_booking(customer_client, worker_id, "tscheck-terminal-guard-cancelled")

    r1 = customer_client.patch(f"/bookings/{booking_id}/cancel")
    assert r1.status_code == 200, r1.text
    assert r1.json()["data"]["status"] == "cancelled"

    # Cancelling again must fail.
    r2 = customer_client.patch(f"/bookings/{booking_id}/cancel")
    assert r2.status_code == 400, r2.text

    # Worker can no longer accept/reject a cancelled booking.
    r3 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r3.status_code == 409, r3.text


def test_rejected_booking_cannot_be_re_decided(customer_client, worker_client):
    worker_id = _get_worker_profile_id(customer_client)
    booking_id = _create_booking(customer_client, worker_id, "tscheck-terminal-guard-rejected")

    r1 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "rejected"})
    assert r1.status_code == 200, r1.text
    assert r1.json()["data"]["status"] == "rejected"

    r2 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r2.status_code == 409, r2.text

    r3 = customer_client.patch(f"/bookings/{booking_id}/cancel")
    assert r3.status_code == 400, r3.text
