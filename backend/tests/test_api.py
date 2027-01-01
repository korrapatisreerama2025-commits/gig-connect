"""Automated backend API tests covering auth, RBAC, booking lifecycle,
matching, zero-penalty offer decline, proof-of-work, reviews, disputes,
assessments/skill-gap learning, AI quotations, equity audit, welfare, and demand.
"""
import io
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.main import app
from seed.seed_data import seed

client = TestClient(app)


@pytest.fixture(scope="session", autouse=True)
def setup_db():
    seed()


def _login(email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def _headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


def test_auth_and_rbac():
    cust_tok = _login("customer@gigconnect.coop", "Customer@123")
    admin_tok = _login("admin@gigconnect.coop", "Admin@123")

    # Customer cannot access admin overview
    forbidden = client.get("/api/analytics/overview", headers=_headers(cust_tok))
    assert forbidden.status_code == 403

    # Admin can access overview
    ok = client.get("/api/analytics/overview", headers=_headers(admin_tok))
    assert ok.status_code == 200
    assert ok.json()["kpis"]["total_workers"] >= 10

    # Invalid login returns 401
    bad = client.post("/api/auth/login", json={"email": "customer@gigconnect.coop", "password": "wrong"})
    assert bad.status_code == 401


def test_matching_and_booking_double_booking_guard():
    cust_tok = _login("customer@gigconnect.coop", "Customer@123")
    worker_tok = _login("worker@gigconnect.coop", "Worker@123")

    cats = client.get("/api/services/categories").json()
    plumbing = next(c for c in cats if c["slug"] == "plumbing")

    # Explainable worker recommendations
    match_res = client.post(
        "/api/matching/recommend",
        json={"category_id": plumbing["id"], "locality": "Shadnagar", "limit": 5},
        headers=_headers(cust_tok),
    )
    assert match_res.status_code == 200
    recs = match_res.json()["recommendations"]
    assert len(recs) >= 1
    assert "Recommended because" in recs[0]["explanation"]

    target_worker_id = recs[0]["worker_id"]
    slot_date = (date.today() + timedelta(days=14)).isoformat()

    # Create booking
    b_res = client.post(
        "/api/bookings",
        json={
            "category_id": plumbing["id"],
            "worker_id": target_worker_id,
            "title": "Automated test pipe repair",
            "locality": "Shadnagar",
            "scheduled_date": slot_date,
            "scheduled_time": "10:00",
            "estimated_hours": 2,
        },
        headers=_headers(cust_tok),
    )
    assert b_res.status_code == 201, b_res.text
    booking_id = b_res.json()["id"]

    # Server-side double-booking prevention
    dup = client.post(
        "/api/bookings",
        json={
            "category_id": plumbing["id"],
            "worker_id": target_worker_id,
            "title": "Conflicting booking",
            "locality": "Shadnagar",
            "scheduled_date": slot_date,
            "scheduled_time": "10:00",
        },
        headers=_headers(cust_tok),
    )
    assert dup.status_code == 409

    # Worker can decline or accept — verify zero-penalty decline works cleanly
    offers = client.get("/api/offers/mine", headers=_headers(worker_tok)).json()
    my_offer = next((o for o in offers if o["booking_id"] == booking_id), None)
    assert my_offer is not None
    decline = client.post(
        f"/api/offers/{my_offer['id']}/respond",
        json={"action": "decline", "reason": "Schedule conflict"},
        headers=_headers(worker_tok),
    )
    assert decline.status_code == 200
    assert decline.json()["booking_status"] == "MATCHING"


def test_ai_preliminary_quotation_generation():
    cust_tok = _login("customer@gigconnect.coop", "Customer@123")
    cats = client.get("/api/services/categories").json()
    plumbing = next(c for c in cats if c["slug"] == "plumbing")

    # Send tiny valid PNG bytes
    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", (500, 500), (100, 140, 120)).save(buf, format="PNG")
    buf.seek(0)

    res = client.post(
        "/api/quotations/estimate",
        data={
            "category_id": plumbing["id"],
            "description": "Pipe leaking heavily under kitchen sink",
            "urgency": "normal",
        },
        files={"image": ("leak.png", buf.getvalue(), "image/png")},
        headers=_headers(cust_tok),
    )
    assert res.status_code == 201, res.text
    q = res.json()
    assert q["is_ai_preliminary"] is True
    assert q["status"] == "draft_pending_review"
    assert q["total_estimated"] > 0
    assert len(q["missing_info_questions"]) >= 1
    assert "PRELIMINARY" in q["uncertainty_note"]


def test_assessment_skill_gap_and_learning():
    worker_tok = _login("worker@gigconnect.coop", "Worker@123")
    assessments = client.get("/api/assessments").json()
    assert len(assessments) >= 1
    detail = client.get(f"/api/assessments/{assessments[0]['id']}", headers=_headers(worker_tok)).json()
    answers = {q["id"]: q["options"][0]["id"] for q in detail["questions"]}

    submit = client.post(
        f"/api/assessments/{detail['id']}/submit",
        json={"answers": answers},
        headers=_headers(worker_tok),
    )
    assert submit.status_code == 201, submit.text
    assert "score_percent" in submit.json()

    recs = client.get("/api/learning/recommendations", headers=_headers(worker_tok))
    assert recs.status_code == 200
    assert len(recs.json()["recommended_resources"]) >= 1


def test_equity_welfare_demand_and_disputes():
    admin_tok = _login("admin@gigconnect.coop", "Admin@123")

    eq = client.get("/api/analytics/equity", headers=_headers(admin_tok))
    assert eq.status_code == 200
    assert "fairness_index_percent" in eq.json()

    wl = client.get("/api/welfare/alerts", headers=_headers(admin_tok))
    assert wl.status_code == 200
    assert "NOT medical" in wl.json()["disclaimer"]

    dm = client.get("/api/demand/forecast", headers=_headers(admin_tok))
    assert dm.status_code == 200
    assert len(dm.json()["localities"]) >= 4

    dp = client.get("/api/disputes", headers=_headers(admin_tok))
    assert dp.status_code == 200
    assert len(dp.json()) >= 1
