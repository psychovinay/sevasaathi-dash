import httpx

BASE_URL = "http://localhost:8001/api"


def test_health_reports_database_connected():
    client = httpx.Client(base_url=BASE_URL, timeout=10.0)
    r = client.get("/health")
    assert r.status_code == 200, r.text
    body = r.json()
    data = body.get("data", body)
    assert data.get("status") == "ok", body
    db = data.get("database", {})
    assert db.get("state") == "connected", f"expected connected db state, got: {db}"
