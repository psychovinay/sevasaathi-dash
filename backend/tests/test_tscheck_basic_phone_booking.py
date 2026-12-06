"""Criterion: Customer can book a basic-phone (call-only) worker; booking succeeds and the IVR
status reflects that no Exotel account is configured in this environment (ivrStatus="not_configured",
with a failed CallLog row created server-side) — this is expected per spec_deviations, not a bug."""
import time


def _get_basic_phone_worker_id(client):
    r = client.get("/workers/search", params={"serviceCategory": "electrical", "area": "Kalyan East"})
    assert r.status_code == 200, r.text
    workers = [w for w in r.json()["data"] if w.get("channel") == "basic_phone"]
    assert workers, "seeded basic-phone worker ('Basic Worker') not found via search"
    return workers[0]["id"]


def test_customer_can_book_basic_phone_worker(customer_client):
    worker_id = _get_basic_phone_worker_id(customer_client)
    payload = {
        "workerId": worker_id,
        "serviceCategory": "electrical",
        "area": "Kalyan East",
        "notes": f"tscheck-basic-phone-booking-{int(time.time())}",
        "offeredPrice": 200,
    }
    r = customer_client.post("/bookings", json=payload)
    assert r.status_code in (200, 201), r.text
    booking = r.json()["data"]
    assert booking["status"] == "pending"
    # No Exotel credentials configured in this environment -> degrades gracefully, never faked.
    assert booking["ivrStatus"] == "not_configured", booking["ivrStatus"]

    booking_id = booking["id"] if "id" in booking else booking.get("_id")
    r2 = customer_client.get("/bookings/me")
    assert r2.status_code == 200, r2.text
    mine = r2.json()["data"]
    found = next((b for b in mine if (b.get("id") or b.get("_id")) == booking_id), None)
    assert found is not None
    assert found["ivrStatus"] == "not_configured"
    assert found["worker"]["channel"] == "basic_phone"

    # cleanup: cancel the booking we just created (still pending, cancellable)
    customer_client.patch(f"/bookings/{booking_id}/cancel")
