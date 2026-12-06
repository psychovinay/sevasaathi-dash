"""Criterion: Worker accept -> complete -> customer rates the booking; worker search results
reflect the resulting ratingAvg/ratingCount."""


def _get_worker_profile_id(worker_client):
    # Use the worker's own profile (not a phone-filtered search match) to avoid picking the
    # wrong worker row when duplicate-phone seed rows exist.
    r = worker_client.get("/workers/me/profile")
    assert r.status_code == 200, r.text
    return r.json()["data"]["id"]


def _create_and_complete_booking(customer_client, worker_client, worker_id, notes):
    payload = {
        "workerId": worker_id,
        "serviceCategory": "plumbing",
        "area": "Kalyan East",
        "notes": notes,
        "offeredPrice": 300,
    }
    r = customer_client.post("/bookings", json=payload)
    assert r.status_code in (200, 201), r.text
    booking_id = r.json()["data"]["id"]

    r2 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r2.status_code == 200, r2.text

    r3 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "completed"})
    assert r3.status_code == 200, r3.text
    return booking_id


def test_customer_can_rate_completed_booking_and_search_reflects_it(customer_client, worker_client):
    worker_id = _get_worker_profile_id(worker_client)
    booking_id = _create_and_complete_booking(customer_client, worker_client, worker_id, "tscheck-rating-flow")

    r = customer_client.post(f"/bookings/{booking_id}/rating", json={"rating": 5, "comment": "tscheck great work"})
    assert r.status_code == 200, r.text
    data = r.json()["data"]
    assert data["rating"] == 5
    assert data["ratingComment"] == "tscheck great work"

    # worker search results now show a ratingCount >= 1 / ratingAvg present for this worker
    r2 = customer_client.get("/workers/search", params={"serviceCategory": "plumbing", "area": "Kalyan East"})
    assert r2.status_code == 200, r2.text
    match = next(w for w in r2.json()["data"] if w["id"] == worker_id)
    assert match["ratingCount"] >= 1, match
    assert match["ratingAvg"] is not None, match


def test_cannot_rate_a_non_completed_booking(customer_client, worker_client):
    worker_id = _get_worker_profile_id(worker_client)
    payload = {
        "workerId": worker_id,
        "serviceCategory": "plumbing",
        "area": "Kalyan East",
        "notes": "tscheck-rating-not-completed",
        "offeredPrice": 300,
    }
    r = customer_client.post("/bookings", json=payload)
    assert r.status_code in (200, 201), r.text
    booking_id = r.json()["data"]["id"]

    r2 = customer_client.post(f"/bookings/{booking_id}/rating", json={"rating": 4})
    assert r2.status_code == 400, r2.text
