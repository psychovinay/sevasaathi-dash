import httpx
import pytest

BASE_URL = "http://localhost:8001/api"


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


def _login(email, password):
    client = httpx.Client(base_url=BASE_URL, timeout=10.0)
    r = client.post("/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, f"login failed for {email}: {r.text}"
    # Session cookie is Secure; httpx's cookie jar won't re-attach a Secure cookie
    # over plain http automatically, so set it explicitly as a default header.
    token = client.cookies.get("ss_session")
    assert token, f"no ss_session cookie returned for {email}"
    client.headers["Cookie"] = f"ss_session={token}"
    return client


@pytest.fixture()
def worker_client():
    client = _login("worker1@test.com", "WorkerPass123")
    yield client
    client.close()


@pytest.fixture()
def customer_client():
    client = _login("customer1@test.com", "CustPass123")
    yield client
    client.close()


@pytest.fixture()
def anon_client():
    client = httpx.Client(base_url=BASE_URL, timeout=10.0)
    yield client
    client.close()


def _login_admin(email, password):
    client = httpx.Client(base_url=BASE_URL, timeout=10.0)
    r = client.post("/auth/admin/login", json={"email": email, "password": password})
    assert r.status_code == 200, f"admin login failed for {email}: {r.text}"
    token = client.cookies.get("ss_session")
    assert token, f"no ss_session cookie returned for {email}"
    client.headers["Cookie"] = f"ss_session={token}"
    return client


@pytest.fixture()
def admin_client():
    client = _login_admin("admin@sevasaathi.test", "AdminPass123")
    yield client
    client.close()
