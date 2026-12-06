"""Criterion: Admin dashboard worker verification/activation workflow - admin can create a new
worker on both channels (smartphone, basic_phone) and verify/activate a pending worker."""
import time


def _basic_phone_payload(suffix):
    return {
        "channel": "basic_phone",
        "fullName": "TEST_ Tscheck Basic Phone Worker",
        "phone": f"9{suffix}"[:10],
        "skills": ["wiring"],
        "serviceCategory": "electrical",
        "experienceYears": 3,
        "location": {"area": "Kalyan East", "city": "Kalyan", "pincode": "421306"},
        "preferredLanguage": "Hindi",
        "availability": {"days": ["mon", "tue"], "shift": "flexible"},
        "verificationStatus": "pending",
        "activationStatus": "inactive",
    }


def _smartphone_payload(suffix):
    return {
        "channel": "smartphone",
        "fullName": "TEST_ Tscheck Smartphone Worker",
        "email": f"tscheck-admin-worker-{suffix}@example.com",
        "password": "TscheckPass123",
        "phone": f"8{suffix}"[:10],
        "skills": ["pipe fitting"],
        "serviceCategory": "plumbing",
        "experienceYears": 2,
        "location": {"area": "Kalyan East", "city": "Kalyan", "pincode": "421306"},
        "preferredLanguage": "English",
        "availability": {"days": ["wed"], "shift": "morning"},
        "verificationStatus": "pending",
        "activationStatus": "inactive",
    }


def test_admin_creates_basic_phone_worker_then_verifies_and_activates(admin_client):
    suffix = str(int(time.time() * 1000))[-9:]
    r = admin_client.post("/admin/workers", json=_basic_phone_payload(suffix))
    assert r.status_code == 201, r.text
    worker = r.json()["data"]
    assert worker["ivrEnabled"] is True
    assert worker["verificationStatus"] == "pending"
    worker_id = worker["id"]

    r2 = admin_client.patch(f"/admin/workers/{worker_id}/status", json={"verificationStatus": "verified", "activationStatus": "active"})
    assert r2.status_code == 200, r2.text
    updated = r2.json()["data"]
    assert updated["verificationStatus"] == "verified"
    assert updated["activationStatus"] == "active"


def test_admin_creates_smartphone_worker_account(admin_client):
    suffix = str(int(time.time() * 1000))[-9:]
    r = admin_client.post("/admin/workers", json=_smartphone_payload(suffix))
    assert r.status_code == 201, r.text
    worker = r.json()["data"]
    assert worker["ivrEnabled"] is False
    worker_id = worker["id"]

    r2 = admin_client.get(f"/admin/workers/{worker_id}")
    assert r2.status_code == 200, r2.text
    assert r2.json()["data"]["account"]["email"] == _smartphone_payload(suffix)["email"]


def test_admin_worker_endpoints_require_admin_role(customer_client):
    suffix = str(int(time.time() * 1000))[-9:]
    r = customer_client.post("/admin/workers", json=_basic_phone_payload(suffix))
    assert r.status_code in (401, 403), r.text
