"""Criterion: admin can view reports via GET /api/admin/reports — total bookings, IVR call
success rate, completed-jobs count, 14-day bookings trend, bookings-by-status breakdown, and
a top-performing-workers list — and the endpoint is gated to the admin role."""


def test_admin_reports_shape(admin_client):
    r = admin_client.get("/admin/reports")
    assert r.status_code == 200, r.text
    data = r.json()["data"]

    assert "bookingsByStatus" in data
    assert isinstance(data["bookingsByStatus"], dict)

    assert "bookingsTrend" in data
    assert isinstance(data["bookingsTrend"], list)
    assert len(data["bookingsTrend"]) == 14
    for point in data["bookingsTrend"]:
        assert "date" in point and "count" in point

    assert "callStats" in data
    call_stats = data["callStats"]
    assert "total" in call_stats and "completed" in call_stats

    assert "topWorkers" in data
    assert isinstance(data["topWorkers"], list)

    total_bookings = sum(data["bookingsByStatus"].values())
    assert total_bookings >= 1


def test_admin_reports_requires_admin_role(customer_client):
    r = customer_client.get("/admin/reports")
    assert r.status_code in (401, 403), r.text
