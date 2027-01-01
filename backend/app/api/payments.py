"""Razorpay UPI payment router (/api/payments) with HMAC-SHA256 verification."""
import hashlib
import hmac
import uuid

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import Booking, User
from app.services.common import log_audit, notify_user

payments_router = APIRouter(prefix="/api/payments", tags=["Payments"])


class CreateOrderPayload(BaseModel):
    booking_id: str


class VerifyPaymentPayload(BaseModel):
    booking_id: str
    razorpay_order_id: str = Field(..., min_length=3)
    razorpay_payment_id: str = Field(..., min_length=3)
    razorpay_signature: str = Field(..., min_length=3)


@payments_router.get("/config")
def payment_config(current_user: User = Depends(get_current_user)):
    configured = bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET)
    return {
        "provider": "razorpay",
        "configured": configured,
        "key_id": settings.RAZORPAY_KEY_ID if configured else None,
        "currency": "INR",
        "mode": "live_or_test_key" if configured else "unconfigured (set RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env)",
    }


@payments_router.post("/create-order")
def create_order(
    payload: CreateOrderPayload,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    booking = (
        db.query(Booking)
        .filter(Booking.id == payload.booking_id, Booking.customer_id == current_user.customer_profile.id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if booking.agreed_amount <= 0:
        raise HTTPException(status_code=400, detail="Booking has no agreed payable amount yet.")

    amount_paise = int(round(booking.agreed_amount * 100))

    if not (settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET):
        return {
            "configured": False,
            "order_id": f"demo_order_{uuid.uuid4().hex[:10]}",
            "amount_paise": amount_paise,
            "currency": "INR",
            "booking_reference": booking.reference_code,
            "note": "Razorpay keys are not configured in .env; no real charge can be made.",
        }

    resp = httpx.post(
        "https://api.razorpay.com/v1/orders",
        auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
        json={
            "amount": amount_paise,
            "currency": "INR",
            "receipt": booking.reference_code,
            "notes": {"booking_id": booking.id},
        },
        timeout=10.0,
    )
    if not resp.is_success:
        raise HTTPException(status_code=502, detail="Payment gateway order creation failed.")
    order = resp.json()
    log_audit(db, "payment.order_created", "booking", booking.id, current_user.id, current_user.role, {"order_id": order.get("id")})
    db.commit()
    return {
        "configured": True,
        "order_id": order["id"],
        "amount_paise": order["amount"],
        "currency": order["currency"],
        "key_id": settings.RAZORPAY_KEY_ID,
        "booking_reference": booking.reference_code,
    }


@payments_router.post("/verify")
def verify_payment(
    payload: VerifyPaymentPayload,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    if not settings.RAZORPAY_KEY_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Razorpay is not configured on this server.",
        )

    body = f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}".encode("utf-8")
    expected = hmac.new(settings.RAZORPAY_KEY_SECRET.encode("utf-8"), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, payload.razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid payment signature.")

    booking = db.query(Booking).filter(Booking.id == payload.booking_id).first()
    if not booking or booking.customer_id != current_user.customer_profile.id:
        raise HTTPException(status_code=404, detail="Booking not found.")

    log_audit(
        db,
        "payment.verified",
        "booking",
        booking.id,
        current_user.id,
        current_user.role,
        {"order_id": payload.razorpay_order_id, "payment_id": payload.razorpay_payment_id},
    )
    if booking.worker:
        notify_user(
            db,
            booking.worker.user_id,
            "Payment Verified",
            f"Customer payment for booking {booking.reference_code} (₹{booking.agreed_amount}) was verified.",
            "payment",
            "/worker/jobs",
        )
    db.commit()
    return {"verified": True, "booking_id": booking.id, "payment_id": payload.razorpay_payment_id}


@payments_router.post("/webhook")
async def razorpay_webhook(request: Request, db: Session = Depends(get_db)):
    if not settings.RAZORPAY_WEBHOOK_SECRET:
        raise HTTPException(status_code=503, detail="Webhook secret not configured.")
    raw = await request.body()
    sig = request.headers.get("X-Razorpay-Signature", "")
    expected = hmac.new(settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"), raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig):
        raise HTTPException(status_code=400, detail="Invalid webhook signature.")
    log_audit(db, "payment.webhook_received", "payment", None, None, "webhook")
    db.commit()
    return {"status": "ok"}
