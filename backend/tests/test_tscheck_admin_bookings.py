"""Criterion: admin can view all bookings on the platform via GET /api/admin/bookings,
with a working status filter and pagination."""
import time


def _get_smartphone_worker_id(client):
    r = client.get("/workers/search", params={"serviceCategory": "plumbing", "area": "Kalyan East"})
    workers = [w for w in r.json()["data"] if w.get("channel") != "basic_phone"]
    assert workers
    return workers[0]["id"]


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


def test_admin_lists_all_bookings_with_filter_and_pagination(admin_client, customer_client):
    worker_id = _get_smartphone_worker_id(customer_client)
    marker = f"tscheck-admin-bookings-{int(time.time())}"
    booking_id = _create_booking(customer_client, worker_id, marker)

    # Unfiltered page includes this freshly created pending booking (across all customers/workers).
    r = admin_client.get("/admin/bookings", params={"page": 1, "limit": 100})
    assert r.status_code == 200, r.text
    data = r.json()["data"]
    assert "items" in data and "total" in data and "page" in data and "limit" in data
    found = next((b for b in data["items"] if (b.get("id") or b.get("_id")) == booking_id), None)
    assert found is not None, "newly created booking missing from admin bookings list"
    assert found["status"] == "pending"

    # Status filter: querying status=pending must include it; status=completed must exclude it.
    r2 = admin_client.get("/admin/bookings", params={"status": "pending", "page": 1, "limit": 100})
    assert r2.status_code == 200
    ids_pending = [(b.get("id") or b.get("_id")) for b in r2.json()["data"]["items"]]
    assert booking_id in ids_pending

    r3 = admin_client.get("/admin/bookings", params={"status": "completed", "page": 1, "limit": 100})
    assert r3.status_code == 200
    ids_completed = [(b.get("id") or b.get("_id")) for b in r3.json()["data"]["items"]]
    assert booking_id not in ids_completed

    # Pagination: limit=1 returns exactly one item and respects page/limit echo.
    r4 = admin_client.get("/admin/bookings", params={"page": 1, "limit": 1})
    assert r4.status_code == 200
    body4 = r4.json()["data"]
    assert len(body4["items"]) == 1
    assert body4["limit"] == 1
    assert body4["total"] >= 1


def test_admin_bookings_requires_admin_role(customer_client):
    r = customer_client.get("/admin/bookings")
    assert r.status_code in (401, 403), r.text
