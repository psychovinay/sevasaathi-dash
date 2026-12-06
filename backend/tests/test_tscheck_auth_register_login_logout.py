"""Criterion: Customer registration, login, logout all work and GET /api/auth/me reflects
signed-in state correctly."""
import time

import httpx

BASE_URL = "http://localhost:8001/api"


def test_register_login_me_logout_flow():
    suffix = int(time.time() * 1000)
    email = f"tscheck-register-{suffix}@example.com"
    password = "TscheckPass123"

    client = httpx.Client(base_url=BASE_URL, timeout=10.0)

    # Register
    r = client.post(
        "/auth/register/customer",
        json={"name": "TEST_ Tscheck Customer", "email": email, "password": password, "phone": "9988776655", "area": "Kalyan East"},
    )
    assert r.status_code == 201, r.text
    body = r.json()["data"]
    assert body["user"]["email"] == email

    token = client.cookies.get("ss_session")
    assert token, "registration did not set a session cookie"
    client.headers["Cookie"] = f"ss_session={token}"

    # /auth/me reflects signed-in state right after registration
    r_me = client.get("/auth/me")
    assert r_me.status_code == 200, r_me.text
    assert r_me.json()["data"]["user"]["email"] == email

    # Logout
    r_logout = client.post("/auth/logout")
    assert r_logout.status_code == 200, r_logout.text

    # /auth/me after logout should no longer show signed in (anon session)
    r_me_after_logout = client.get("/auth/me")
    assert r_me_after_logout.status_code == 200, r_me_after_logout.text
    assert r_me_after_logout.json()["data"] is None, r_me_after_logout.text

    # Log back in with same credentials
    fresh_client = httpx.Client(base_url=BASE_URL, timeout=10.0)
    r_login = fresh_client.post("/auth/login", json={"email": email, "password": password})
    assert r_login.status_code == 200, r_login.text
    token2 = fresh_client.cookies.get("ss_session")
    assert token2
    fresh_client.headers["Cookie"] = f"ss_session={token2}"

    r_me2 = fresh_client.get("/auth/me")
    assert r_me2.status_code == 200, r_me2.text
    assert r_me2.json()["data"]["user"]["email"] == email

    client.close()
    fresh_client.close()


def test_login_rejects_wrong_password():
    client = httpx.Client(base_url=BASE_URL, timeout=10.0)
    r = client.post("/auth/login", json={"email": "customer1@test.com", "password": "WrongPassword999"})
    assert r.status_code in (400, 401), r.text
    client.close()
