"""Criterion: Twilio IVR webhooks are protected by signature verification (X-Twilio-Signature)
and fail closed (403) when missing/invalid or when TWILIO_AUTH_TOKEN isn't configured — Exotel
was replaced by Twilio; there is no shared-secret ?token= query param anymore."""
import httpx

BASE_URL = "http://localhost:8001/api"


def test_webhooks_reject_missing_signature_on_all_endpoints():
    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        for path in ("/webhooks/twilio/voice", "/webhooks/twilio/gather", "/webhooks/twilio/status", "/webhooks/twilio/inbound"):
            r = anon.post(path)
            assert r.status_code == 403, f"{path}: {r.text}"
            body = r.json()
            assert body["success"] is False
            assert body["error"]["status"] == 403
    finally:
        anon.close()


def test_webhook_rejects_even_with_a_fake_signature_header():
    anon = httpx.Client(base_url=BASE_URL, timeout=10.0)
    try:
        r = anon.post("/webhooks/twilio/status", headers={"X-Twilio-Signature": "definitely-fake"})
        assert r.status_code == 403, r.text
    finally:
        anon.close()
