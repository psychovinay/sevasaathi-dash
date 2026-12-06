"""Criterion: Notifications - creating a booking generates an in-app notification for the
other party; unread count reflects it; marking all read clears the badge."""


def _get_worker_profile_id(client):
    r = client.get("/workers/search", params={"serviceCategory": "plumbing", "area": "Kalyan East"})
    workers = [w for w in r.json()["data"] if w.get("phone") == "+919876543210"]
    assert workers, "seeded smartphone worker not found via search"
    return workers[0]["id"]


def test_booking_creation_notifies_worker_and_mark_all_read_clears_badge(customer_client, worker_client):
    worker_id = _get_worker_profile_id(customer_client)

    before = worker_client.get("/notifications").json()["data"]
    unread_before = before["unread"]

    r = customer_client.post(
        "/bookings",
        json={
            "workerId": worker_id,
            "serviceCategory": "plumbing",
            "area": "Kalyan East",
            "notes": "tscheck-notification-flow",
            "offeredPrice": 275,
        },
    )
    assert r.status_code in (200, 201), r.text

    after = worker_client.get("/notifications")
    assert after.status_code == 200, after.text
    after_data = after.json()["data"]
    assert after_data["unread"] >= unread_before + 1, after_data
    assert any("tscheck-notification-flow" in (n.get("body") or "") or n["type"].startswith("booking") for n in after_data["items"])

    # mark all read clears the unread count
    r2 = worker_client.patch("/notifications/read-all")
    assert r2.status_code == 200, r2.text

    final = worker_client.get("/notifications").json()["data"]
    assert final["unread"] == 0, final


def test_notifications_require_auth(anon_client):
    r = anon_client.get("/notifications")
    assert r.status_code in (401, 403), r.text
