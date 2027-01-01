"""Tests for production-readiness endpoints: readiness probe, Phone OTP,
Razorpay payment order config, and Haversine geo-distance worker sorting.
"""
from fastapi.testclient import TestClient

from app.main import app
from seed.seed_data import seed

client = TestClient(app)


def _login(email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_readiness_probe():
    seed()
    res = client.get("/api/health/ready")
    assert res.status_code == 200
    data = res.json()
    assert data["ready"] is True
    assert data["database_connected"] is True
    for key in ["storage", "sms", "payments", "vision_ai", "translation", "speech_recognition"]:
        assert key in data["integrations"]


def test_phone_otp_login_flow():
    seed()
    phone = "+91-9701000201"
    req = client.post("/api/auth/otp/request", json={"phone": phone})
    assert req.status_code == 200, req.text
    otp = req.json().get("dev_otp_preview")
    assert otp and len(otp) == 6

    bad = client.post("/api/auth/otp/verify", json={"phone": phone, "otp": "000000"})
    assert bad.status_code == 401

    ok = client.post("/api/auth/otp/verify", json={"phone": phone, "otp": otp})
    assert ok.status_code == 200, ok.text
    assert ok.json()["access_token"]
    assert ok.json()["user"]["role"] == "worker"


def test_payment_config_and_order_creation():
    seed()
    cust_tok = _login("customer@gigconnect.coop", "Customer@123")
    headers = {"Authorization": f"Bearer {cust_tok}"}

    cfg = client.get("/api/payments/config", headers=headers)
    assert cfg.status_code == 200
    assert cfg.json()["provider"] == "razorpay"

    bookings = client.get("/api/bookings", headers=headers).json()
    assert len(bookings) >= 1
    order = client.post("/api/payments/create-order", json={"booking_id": bookings[0]["id"]}, headers=headers)
    assert order.status_code == 200, order.text
    assert order.json()["amount_paise"] > 0


def test_geo_distance_worker_sorting():
    seed()
    res = client.get("/api/workers?lat=17.4483&lon=78.3915&radius_km=50")
    assert res.status_code == 200
    items = res.json()["items"]
    assert len(items) >= 1
    distances = [w["distance_km"] for w in items if w.get("distance_km") is not None]
    assert distances == sorted(distances)
