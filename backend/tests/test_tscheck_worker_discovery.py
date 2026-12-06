"""Criterion: Customer can discover workers by service + area."""


def test_search_returns_verified_active_worker(anon_client):
    r = anon_client.get("/workers/search", params={"serviceCategory": "plumbing", "area": "Kalyan East"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["success"] is True
    workers = body["data"]
    assert isinstance(workers, list)
    matched = [w for w in workers if w.get("phone") == "+919876543210"]
    assert matched, f"expected seeded worker1 in results, got: {workers}"
    w = matched[0]
    assert w["serviceCategory"] == "plumbing"
    assert w["channel"] == "smartphone"
    assert w["verificationStatus"] == "verified"
    assert w["activationStatus"] == "active"


def test_search_no_results_for_unrelated_category(anon_client):
    r = anon_client.get("/workers/search", params={"serviceCategory": "painting", "area": "Nonexistent Area XYZ"})
    assert r.status_code == 200, r.text
    assert r.json()["data"] == []
