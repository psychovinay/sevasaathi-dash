"""Criterion: Worker sees booking requests and can accept/decline; and mark accepted complete.
Also: role-based rejection on /bookings/me (worker) and /bookings/worker (customer)."""


def _get_worker_profile_id(worker_client):
    # Use the worker's own profile (not a phone-filtered search match) to avoid picking the
    # wrong worker row when duplicate-phone seed rows exist.
    r = worker_client.get("/workers/me/profile")
    assert r.status_code == 200, r.text
    return r.json()["data"]["id"]


def _create_booking(customer_client, worker_id, notes):
    payload = {
        "workerId": worker_id,
        "serviceCategory": "plumbing",
        "area": "Kalyan East",
        "notes": notes,
        "offeredPrice": 250,
    }
    r = customer_client.post("/bookings", json=payload)
    assert r.status_code in (200, 201), r.text
    b = r.json()["data"]
    return b["id"] if "id" in b else b.get("_id")


def test_worker_accept_and_complete(customer_client, worker_client):
    worker_id = _get_worker_profile_id(worker_client)
    booking_id = _create_booking(customer_client, worker_id, "tscheck-worker-accept-complete")

    # Worker sees it in their list
    r = worker_client.get("/bookings/worker")
    assert r.status_code == 200, r.text
    mine = r.json()["data"]
    assert any((b.get("id") or b.get("_id")) == booking_id for b in mine)

    # Accept
    r2 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r2.status_code == 200, r2.text
    assert r2.json()["data"]["status"] == "accepted"

    # Mark complete
    r3 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "completed"})
    assert r3.status_code == 200, r3.text
    assert r3.json()["data"]["status"] == "completed"


def test_worker_decline(customer_client, worker_client):
    worker_id = _get_worker_profile_id(worker_client)
    booking_id = _create_booking(customer_client, worker_id, "tscheck-worker-decline")

    r = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "rejected"})
    assert r.status_code == 200, r.text
    assert r.json()["data"]["status"] == "rejected"


def test_role_based_rejection(customer_client, worker_client):
    # worker hitting /bookings/me (customer-only) -> 403
    r1 = worker_client.get("/bookings/me")
    assert r1.status_code == 403, r1.text

    # customer hitting /bookings/worker (worker-only) -> 403
    r2 = customer_client.get("/bookings/worker")
    assert r2.status_code == 403, r2.text
