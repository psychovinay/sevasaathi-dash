"""Criterion: Customer <-> worker price negotiation over up to 3 rounds, with negotiation history
and turn-based guard rails (can't accept/reject/counter out of turn or past round cap)."""


def _get_worker_profile_id(worker_client):
    # Use the worker's own profile (not a phone-filtered search match) to avoid picking the
    # wrong worker row when duplicate-phone seed rows exist.
    r = worker_client.get("/workers/me/profile")
    assert r.status_code == 200, r.text
    return r.json()["data"]["id"]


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
    assert b["round"] == 1
    assert b["lastOfferBy"] == "customer"
    assert len(b["negotiationHistory"]) == 1
    return b["id"] if "id" in b else b.get("_id")


def test_full_negotiation_round_trip_and_cap(customer_client, worker_client):
    worker_id = _get_worker_profile_id(worker_client)
    booking_id = _create_booking(customer_client, worker_id, "tscheck-negotiation-full", price=300)

    # Worker cannot accept/reject directly then counter twice simultaneously - but first,
    # a worker trying to respond via /respond (customer-only route) must fail.
    r_wrong_route = worker_client.post(f"/bookings/{booking_id}/respond", json={"action": "accept"})
    assert r_wrong_route.status_code in (403, 404, 409), r_wrong_route.text

    # Round 1->2: worker counters the customer's initial offer.
    r1 = worker_client.post(f"/bookings/{booking_id}/counter", json={"price": 400, "note": "tscheck counter 1"})
    assert r1.status_code == 200, r1.text
    b1 = r1.json()["data"]
    assert b1["round"] == 2
    assert b1["lastOfferBy"] == "worker"
    assert b1["status"] == "negotiating"
    assert len(b1["negotiationHistory"]) == 2
    assert b1["negotiationHistory"][-1]["price"] == 400

    # Worker trying to counter again immediately (not their turn) must fail.
    r_again = worker_client.post(f"/bookings/{booking_id}/counter", json={"price": 410})
    assert r_again.status_code == 409, r_again.text

    # Round 2->3: customer counters back.
    r2 = customer_client.post(f"/bookings/{booking_id}/respond", json={"action": "counter", "price": 350, "note": "tscheck counter 2"})
    assert r2.status_code == 200, r2.text
    b2 = r2.json()["data"]
    assert b2["round"] == 3
    assert b2["lastOfferBy"] == "customer"
    assert len(b2["negotiationHistory"]) == 3

    # Round cap reached (round == MAX == 3): worker cannot counter again, only accept/reject.
    r_cap = worker_client.post(f"/bookings/{booking_id}/counter", json={"price": 360})
    assert r_cap.status_code == 400, r_cap.text
    assert "3" in r_cap.text or "Maximum" in r_cap.text

    # Worker accepts the final offer instead.
    r3 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r3.status_code == 200, r3.text
    assert r3.json()["data"]["status"] == "accepted"

    # Once accepted, worker can't accept/reject again (not awaiting a direct response anymore).
    r4 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "rejected"})
    assert r4.status_code == 409, r4.text


def test_worker_cannot_accept_while_own_counter_pending(customer_client, worker_client):
    worker_id = _get_worker_profile_id(worker_client)
    booking_id = _create_booking(customer_client, worker_id, "tscheck-negotiation-turn-guard", price=200)

    # Worker counters -> ball is in customer's court now.
    r1 = worker_client.post(f"/bookings/{booking_id}/counter", json={"price": 260})
    assert r1.status_code == 200, r1.text

    # Worker tries to accept/reject their own pending counter -> must be rejected (not their turn).
    r2 = worker_client.patch(f"/bookings/{booking_id}/status", json={"status": "accepted"})
    assert r2.status_code == 409, r2.text

    # Customer tries to counter before worker has replied with a counter is fine (this is correct
    # turn) but let's also check customer can't call /respond when lastOfferBy isn't worker... here
    # it IS worker's turn-resolved (lastOfferBy=worker) so respond should succeed to accept.
    r3 = customer_client.post(f"/bookings/{booking_id}/respond", json={"action": "accept"})
    assert r3.status_code == 200, r3.text
    assert r3.json()["data"]["status"] == "accepted"

    # Customer can't respond again once already accepted.
    r4 = customer_client.post(f"/bookings/{booking_id}/respond", json={"action": "reject"})
    assert r4.status_code == 409, r4.text
