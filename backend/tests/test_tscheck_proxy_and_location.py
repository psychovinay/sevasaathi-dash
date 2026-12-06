"""Tests for Proxy-Powered Access and 25 KM Location-Based Discovery."""
import pytest
import httpx
from bson import ObjectId
import time

def test_proxy_registration_and_workflow(anon_client: httpx.Client, admin_client: httpx.Client, base_url: str):
    ts = int(time.time() * 1000)
    proxy_email = f"proxy_{ts}@test.com"
    proxy_phone = f"+9198{str(ts)[-8:]}"
    r = anon_client.post(
        "/auth/register/proxy",
        json={
            "name": "Community Proxy Leader",
            "email": proxy_email,
            "password": "ProxyPassword123",
            "phone": proxy_phone,
            "relationship": "Community Leader",
            "area": "Kalyan West",
        },
    )
    assert r.status_code == 201, r.text
    proxy_data = r.json()["data"]
    assert proxy_data["user"]["role"] == "proxy"

    # Authenticated client for this proxy with cookies
    client = httpx.Client(base_url=base_url)
    lr = client.post("/auth/login", json={"email": proxy_email, "password": "ProxyPassword123"})
    assert lr.status_code == 200, lr.text
    token = client.cookies.get("ss_session")
    assert token
    client.headers["Cookie"] = f"ss_session={token}"

    # 2. Proxy requests representation for a non-smartphone worker
    worker_phone = f"+9199{str(ts + 1)[-8:]}"
    r = client.post(
        "/proxy/workers/request",
        json={
            "workerName": "Non-Smartphone Artisan",
            "workerPhone": worker_phone,
            "serviceCategory": "plumbing",
            "skills": ["pipe fitting"],
            "experienceYears": 6,
            "area": "Kalyan East",
            "consentGiven": True,
            "consentMethod": "verbal_confirmed",
            "notes": "Verified in person at community center",
        },
    )
    assert r.status_code == 201, r.text
    auth_res = r.json()["data"]
    auth_id = auth_res["authorizationId"]
    worker_id = auth_res["worker"]["id"]
    assert auth_res["status"] == "pending"

    # 3. Check proxy workers list shows pending
    r = client.get("/proxy/workers")
    assert r.status_code == 200, r.text
    workers_list = r.json()["data"]
    assert len(workers_list) >= 1
    assert any(w["id"] == worker_id for w in workers_list)

    # 4. Proxy cannot update availability or decisions until approved
    r = client.patch(f"/proxy/workers/{worker_id}/availability", json={"isOnline": False})
    assert r.status_code == 403

    # 5. Admin reviews and approves proxy authorization
    r = admin_client.patch(f"/admin/proxies/{auth_id}/approval", json={"action": "approve", "notes": "Approved by phone verification"})
    assert r.status_code == 200, r.text
    assert r.json()["data"]["status"] == "approved"

    # 6. Now proxy can toggle availability and edit worker profile
    r = client.patch(f"/proxy/workers/{worker_id}/availability", json={"isOnline": True})
    assert r.status_code == 200, r.text

    r = client.patch(f"/proxy/workers/{worker_id}/profile", json={"fullName": "Non-Smartphone Artisan Updated"})
    assert r.status_code == 200, r.text
    assert r.json()["data"]["fullName"] == "Non-Smartphone Artisan Updated"

    # 7. Check activity log
    r = client.get("/proxy/activity")
    assert r.status_code == 200, r.text
    logs = r.json()["data"]
    assert len(logs) >= 2

    # 8. Check worker search includes this worker with distance and proxy representative info
    r = client.get("/workers/search?serviceCategory=plumbing&area=Kalyan+West")
    assert r.status_code == 200, r.text
    found = [w for w in r.json()["data"] if w["id"] == worker_id]
    assert len(found) == 1
    w_match = found[0]
    assert w_match["channel"] == "proxy_managed"
    assert w_match["distanceKm"] is not None
    assert w_match["distanceKm"] <= 25.0
    assert w_match["proxy"]["proxyName"] == "Community Proxy Leader"


def test_location_distance_and_25km_radius(anon_client: httpx.Client):
    client = anon_client
    # Kalyan West coordinates: (19.2437, 73.1355)
    # Search nearby workers within 25 KM
    r = client.get("/workers/search?lat=19.2437&lng=73.1355&radius=25")
    assert r.status_code == 200, r.text
    data = r.json()["data"]
    assert len(data) > 0
    # Ensure all returned workers have distance <= 25 KM
    for w in data:
        if w.get("distanceKm") is not None:
            assert w["distanceKm"] <= 25.0

    # Ensure results are sorted by distance ascending
    distances = [w["distanceKm"] for w in data if w.get("distanceKm") is not None]
    assert distances == sorted(distances)

    # Search with distant coordinate (e.g., Pune lat=18.5204, lng=73.8567 ~ 110 KM away)
    r = client.get("/workers/search?lat=18.5204&lng=73.8567&radius=25")
    assert r.status_code == 200, r.text
    # Should exclude Kalyan/Mumbai workers with radius 25
    assert len(r.json()["data"]) == 0

    # When expandRadius=true, it should find them
    r = client.get("/workers/search?lat=18.5204&lng=73.8567&expandRadius=true")
    assert r.status_code == 200, r.text
    assert len(r.json()["data"]) > 0
