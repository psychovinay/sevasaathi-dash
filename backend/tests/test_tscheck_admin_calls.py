"""Criterion: admin can view the IVR call log via GET /api/admin/calls, with pagination,
and the endpoint is gated to the admin role. (Historical/seed call-log rows already exist in
this environment, so pagination/shape are checked against existing data rather than injecting
a new row through a webhook — Twilio webhooks require a real signed request, see
test_tscheck_twilio_webhooks.py.)"""


def test_admin_lists_call_logs_with_pagination(admin_client):
    r = admin_client.get("/admin/calls", params={"page": 1, "limit": 100})
    assert r.status_code == 200, r.text
    data = r.json()["data"]
    assert "items" in data and "total" in data and "page" in data and "limit" in data
    assert isinstance(data["items"], list)
    if data["items"]:
        row = data["items"][0]
        for field in ("id", "direction", "purpose", "status", "createdAt"):
            assert field in row, row

    # Pagination respected.
    r2 = admin_client.get("/admin/calls", params={"page": 1, "limit": 1})
    assert r2.status_code == 200
    body2 = r2.json()["data"]
    assert body2["limit"] == 1
    assert len(body2["items"]) <= 1


def test_admin_calls_requires_admin_role(customer_client):
    r = customer_client.get("/admin/calls")
    assert r.status_code in (401, 403), r.text
