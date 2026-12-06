"""Criterion: Worker online/offline availability toggle and self-service profile update."""


def test_worker_can_toggle_availability_and_update_profile(worker_client):
    # Read current profile to restore state afterward.
    r0 = worker_client.get("/workers/me/profile")
    assert r0.status_code == 200, r0.text
    original = r0.json()["data"]
    original_online = original.get("isOnline")

    # Toggle availability to the opposite value, then back.
    toggled = not bool(original_online)
    r1 = worker_client.patch("/workers/me/availability", json={"isOnline": toggled})
    assert r1.status_code == 200, r1.text
    assert r1.json()["data"]["isOnline"] == toggled

    r2 = worker_client.patch("/workers/me/availability", json={"isOnline": original_online})
    assert r2.status_code == 200, r2.text
    assert r2.json()["data"]["isOnline"] == original_online

    # Update a benign profile field (experienceYears) and restore it.
    original_years = original.get("experienceYears")
    new_years = (original_years or 0) + 1
    r3 = worker_client.patch("/workers/me/profile", json={"experienceYears": new_years})
    assert r3.status_code == 200, r3.text
    assert r3.json()["data"]["experienceYears"] == new_years

    r4 = worker_client.patch("/workers/me/profile", json={"experienceYears": original_years})
    assert r4.status_code == 200, r4.text
    assert r4.json()["data"]["experienceYears"] == original_years


def test_availability_and_profile_update_require_worker_role(customer_client):
    r1 = customer_client.patch("/workers/me/availability", json={"isOnline": True})
    assert r1.status_code in (401, 403), r1.text

    r2 = customer_client.patch("/workers/me/profile", json={"experienceYears": 5})
    assert r2.status_code in (401, 403), r2.text
