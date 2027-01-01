"""Booking lifecycle, offers, reviews, messages, and notifications routers."""
from datetime import date, datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import (
    Booking,
    BookingStatusHistory,
    JobOffer,
    Message,
    Notification,
    Review,
    ServiceCategory,
    User,
    WorkerProfile,
)
from app.services.common import (
    generate_booking_reference,
    has_schedule_conflict,
    log_audit,
    notify_user,
    transition_booking_status,
)

bookings_router = APIRouter(prefix="/api/bookings", tags=["Bookings"])
offers_router = APIRouter(prefix="/api/offers", tags=["Job Offers"])
reviews_router = APIRouter(prefix="/api/reviews", tags=["Reviews"])
messages_router = APIRouter(prefix="/api/messages", tags=["Messages"])
notifications_router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


class BookingCreate(BaseModel):
    category_id: str
    worker_id: Optional[str] = None
    service_request_id: Optional[str] = None
    title: str = Field(..., min_length=3, max_length=200)
    description: str = ""
    locality: str = Field(..., min_length=2, max_length=120)
    address: str = ""
    scheduled_date: date
    scheduled_time: str = "10:00"
    estimated_hours: float = Field(2.0, gt=0, le=24)
    agreed_amount: float = Field(0.0, ge=0)
    matching_explanation: str = ""


class StatusUpdatePayload(BaseModel):
    status: str
    note: str = ""


class OfferRespondPayload(BaseModel):
    action: str = Field(..., pattern="^(accept|decline)$")
    reason: str = ""


class ReviewCreate(BaseModel):
    booking_id: str
    rating: int = Field(..., ge=1, le=5)
    comment: str = ""


class MessageCreate(BaseModel):
    booking_id: str
    content: str = Field(..., min_length=1, max_length=2000)


def _ensure_booking_access(booking: Booking, user: User) -> None:
    if user.role == "admin":
        return
    if user.role == "customer" and user.customer_profile and booking.customer_id == user.customer_profile.id:
        return
    if user.role == "worker" and user.worker_profile and booking.worker_id == user.worker_profile.id:
        return
    # Also allow worker with pending offer on this booking
    if user.role == "worker" and user.worker_profile:
        if any(o.worker_id == user.worker_profile.id for o in booking.offers):
            return
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this booking.")


def _serialize_booking(b: Booking, detailed: bool = False) -> dict:
    data = {
        "id": b.id,
        "reference_code": b.reference_code,
        "category_id": b.category_id,
        "category_name": b.category.name if b.category else "",
        "customer_id": b.customer_id,
        "customer_name": b.customer.user.full_name if b.customer and b.customer.user else "Customer",
        "worker_id": b.worker_id,
        "worker_name": b.worker.user.full_name if b.worker and b.worker.user else None,
        "title": b.title,
        "description": b.description,
        "locality": b.locality,
        "address": b.address,
        "scheduled_date": b.scheduled_date.isoformat() if b.scheduled_date else None,
        "scheduled_time": b.scheduled_time,
        "estimated_hours": b.estimated_hours,
        "agreed_amount": round(b.agreed_amount or 0.0, 2),
        "status": b.status,
        "matching_explanation": b.matching_explanation,
        "cancellation_reason": b.cancellation_reason,
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "has_review": b.review is not None,
    }
    if detailed:
        data["status_history"] = [
            {
                "from_status": h.from_status,
                "to_status": h.to_status,
                "note": h.note,
                "created_at": h.created_at.isoformat() if h.created_at else None,
            }
            for h in sorted(b.status_history, key=lambda x: x.created_at)
        ]
        data["proofs"] = [
            {
                "id": p.id,
                "before_image_urls": p.before_image_urls,
                "after_image_urls": p.after_image_urls,
                "completion_notes": p.completion_notes,
                "ai_check_flags": p.ai_check_flags,
                "review_status": p.review_status,
                "submitted_at": p.submitted_at.isoformat() if p.submitted_at else None,
            }
            for p in b.proofs
        ]
        data["review"] = (
            {
                "id": b.review.id,
                "rating": b.review.rating,
                "comment": b.review.comment,
                "created_at": b.review.created_at.isoformat() if b.review.created_at else None,
            }
            if b.review
            else None
        )
        data["disputes"] = [
            {
                "id": d.id,
                "reason": d.reason,
                "status": d.status,
                "resolution_summary": d.resolution_summary,
                "created_at": d.created_at.isoformat() if d.created_at else None,
            }
            for d in b.disputes
        ]
    return data


# -------------------- Bookings --------------------
@bookings_router.post("", status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    customer = current_user.customer_profile
    cat = db.query(ServiceCategory).filter(ServiceCategory.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Service category not found.")

    worker = None
    if payload.worker_id:
        worker = db.query(WorkerProfile).filter(WorkerProfile.id == payload.worker_id).first()
        if not worker:
            raise HTTPException(status_code=404, detail="Selected worker not found.")
        if has_schedule_conflict(db, worker.id, payload.scheduled_date, payload.scheduled_time):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This worker already has an active booking on the selected date and time slot.",
            )

    agreed = payload.agreed_amount if payload.agreed_amount > 0 else round(
        (worker.hourly_rate if worker else cat.base_rate) * payload.estimated_hours, 2
    )
    initial_status = "OFFERED" if worker else "REQUESTED"

    booking = Booking(
        reference_code=generate_booking_reference(),
        service_request_id=payload.service_request_id,
        customer_id=customer.id,
        worker_id=worker.id if worker else None,
        category_id=cat.id,
        title=payload.title,
        description=payload.description,
        locality=payload.locality,
        address=payload.address,
        scheduled_date=payload.scheduled_date,
        scheduled_time=payload.scheduled_time,
        estimated_hours=payload.estimated_hours,
        agreed_amount=agreed,
        status=initial_status,
        matching_explanation=payload.matching_explanation,
    )
    db.add(booking)
    db.flush()

    db.add(
        BookingStatusHistory(
            booking_id=booking.id,
            from_status=None,
            to_status=initial_status,
            changed_by_user_id=current_user.id,
            note="Booking created by customer.",
        )
    )

    notify_user(
        db,
        current_user.id,
        "Booking Created",
        f"Your booking {booking.reference_code} ({cat.name}) has been submitted.",
        "booking",
        f"/customer/bookings/{booking.id}",
    )

    if worker:
        offer = JobOffer(
            booking_id=booking.id,
            worker_id=worker.id,
            match_score=88.0,
            match_explanation=payload.matching_explanation or f"Directly requested for {cat.name} in {payload.locality}.",
            offered_amount=agreed,
            status="pending",
        )
        db.add(offer)
        notify_user(
            db,
            worker.user_id,
            "New Job Offer",
            f"You have a new {cat.name} job offer ({booking.reference_code}) in {payload.locality}.",
            "offer",
            "/worker/offers",
        )

    log_audit(db, "booking.created", "booking", booking.id, current_user.id, current_user.role, {"ref": booking.reference_code})
    db.commit()
    db.refresh(booking)
    return _serialize_booking(booking, detailed=True)


@bookings_router.get("")
def list_bookings(
    status_filter: Optional[str] = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Booking)
    if current_user.role == "customer":
        query = query.filter(Booking.customer_id == current_user.customer_profile.id)
    elif current_user.role == "worker":
        query = query.filter(Booking.worker_id == current_user.worker_profile.id)
    if status_filter:
        query = query.filter(Booking.status == status_filter)
    items = query.order_by(Booking.created_at.desc()).all()
    return [_serialize_booking(b) for b in items]


@bookings_router.get("/{booking_id}")
def get_booking(
    booking_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    _ensure_booking_access(booking, current_user)
    return _serialize_booking(booking, detailed=True)


@bookings_router.post("/{booking_id}/status")
def update_booking_status(
    booking_id: str,
    payload: StatusUpdatePayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    _ensure_booking_access(booking, current_user)

    target = payload.status.upper()
    if target == "COMPLETED" and current_user.role not in {"customer", "admin"}:
        raise HTTPException(status_code=403, detail="Only the customer or an administrator can confirm completion.")

    transition_booking_status(db, booking, target, current_user.id, payload.note)
    if target == "CANCELLED":
        booking.cancellation_reason = payload.note
    if target == "COMPLETED" and booking.worker:
        booking.worker.completed_jobs = (booking.worker.completed_jobs or 0) + 1

    # Notify counterparty
    if booking.customer and booking.customer.user_id != current_user.id:
        notify_user(
            db,
            booking.customer.user_id,
            f"Booking {target.replace('_', ' ').title()}",
            f"Booking {booking.reference_code} is now {target}.",
            "booking",
            f"/customer/bookings/{booking.id}",
        )
    if booking.worker and booking.worker.user_id != current_user.id:
        notify_user(
            db,
            booking.worker.user_id,
            f"Booking {target.replace('_', ' ').title()}",
            f"Booking {booking.reference_code} is now {target}.",
            "booking",
            "/worker/jobs",
        )

    log_audit(db, f"booking.status_{target.lower()}", "booking", booking.id, current_user.id, current_user.role)
    db.commit()
    db.refresh(booking)
    return _serialize_booking(booking, detailed=True)


@bookings_router.get("/{booking_id}/receipt")
def get_booking_receipt(
    booking_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    _ensure_booking_access(booking, current_user)
    return {
        "receipt_number": f"RCPT-{booking.reference_code}",
        "platform": "GIG CONNECT Cooperative Marketplace",
        "reference_code": booking.reference_code,
        "status": booking.status,
        "service_category": booking.category.name if booking.category else "",
        "title": booking.title,
        "customer_name": booking.customer.user.full_name if booking.customer and booking.customer.user else "",
        "worker_name": booking.worker.user.full_name if booking.worker and booking.worker.user else "Unassigned",
        "locality": booking.locality,
        "scheduled_date": booking.scheduled_date.isoformat() if booking.scheduled_date else None,
        "scheduled_time": booking.scheduled_time,
        "estimated_hours": booking.estimated_hours,
        "amount_total": round(booking.agreed_amount or 0.0, 2),
        "currency": "INR",
        "issued_at": datetime.now(timezone.utc).isoformat(),
    }


# -------------------- Offers --------------------
@offers_router.get("/mine")
def my_offers(
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    offers = db.query(JobOffer).filter(JobOffer.worker_id == w.id).order_by(JobOffer.created_at.desc()).all()
    return [
        {
            "id": o.id,
            "booking_id": o.booking_id,
            "reference_code": o.booking.reference_code if o.booking else "",
            "title": o.booking.title if o.booking else "",
            "category_name": o.booking.category.name if o.booking and o.booking.category else "",
            "locality": o.booking.locality if o.booking else "",
            "scheduled_date": o.booking.scheduled_date.isoformat() if o.booking and o.booking.scheduled_date else None,
            "scheduled_time": o.booking.scheduled_time if o.booking else "",
            "offered_amount": o.offered_amount,
            "match_score": o.match_score,
            "match_explanation": o.match_explanation,
            "status": o.status,
            "decline_reason": o.decline_reason,
            "created_at": o.created_at.isoformat() if o.created_at else None,
        }
        for o in offers
    ]


@offers_router.post("/{offer_id}/respond")
def respond_to_offer(
    offer_id: str,
    payload: OfferRespondPayload,
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    offer = db.query(JobOffer).filter(JobOffer.id == offer_id, JobOffer.worker_id == w.id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Job offer not found.")
    if offer.status != "pending":
        raise HTTPException(status_code=400, detail=f"This offer has already been {offer.status}.")

    booking = offer.booking
    offer.responded_at = datetime.now(timezone.utc)

    if payload.action == "accept":
        if has_schedule_conflict(db, w.id, booking.scheduled_date, booking.scheduled_time, exclude_booking_id=booking.id):
            raise HTTPException(status_code=409, detail="You already have another active booking at that date and time.")
        offer.status = "accepted"
        booking.worker_id = w.id
        transition_booking_status(db, booking, "ACCEPTED", current_user.id, "Accepted by worker.")
        notify_user(
            db,
            booking.customer.user_id,
            "Job Offer Accepted",
            f"{current_user.full_name} accepted your booking {booking.reference_code}.",
            "booking",
            f"/customer/bookings/{booking.id}",
        )
    else:
        # Zero penalty policy: declining an unsuitable offer never penalizes the worker
        offer.status = "declined"
        offer.decline_reason = payload.reason or "Declined as unsuitable (no penalty applied)."
        if booking.worker_id == w.id:
            booking.worker_id = None
        transition_booking_status(db, booking, "MATCHING", current_user.id, "Offer declined by worker (no penalty).")
        notify_user(
            db,
            booking.customer.user_id,
            "Finding Another Worker",
            f"Your booking {booking.reference_code} is back in matching to find another available worker.",
            "info",
            f"/customer/bookings/{booking.id}",
        )

    log_audit(db, f"offer.{payload.action}ed", "job_offer", offer.id, current_user.id, current_user.role)
    db.commit()
    return {"offer_id": offer.id, "status": offer.status, "booking_status": booking.status}


# -------------------- Reviews --------------------
@reviews_router.post("", status_code=status.HTTP_201_CREATED)
def submit_review(
    payload: ReviewCreate,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    customer = current_user.customer_profile
    booking = db.query(Booking).filter(Booking.id == payload.booking_id, Booking.customer_id == customer.id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if booking.status != "COMPLETED":
        raise HTTPException(status_code=400, detail="Reviews can only be submitted after booking completion.")
    if not booking.worker_id:
        raise HTTPException(status_code=400, detail="Booking has no assigned worker.")
    if booking.review:
        raise HTTPException(status_code=409, detail="You have already reviewed this booking.")

    rev = Review(
        booking_id=booking.id,
        customer_id=customer.id,
        worker_id=booking.worker_id,
        rating=payload.rating,
        comment=payload.comment,
    )
    db.add(rev)
    db.flush()

    all_revs = db.query(Review).filter(Review.worker_id == booking.worker_id).all()
    worker = booking.worker
    worker.rating_count = len(all_revs)
    worker.rating_avg = round(sum(r.rating for r in all_revs) / max(1, len(all_revs)), 2)

    notify_user(
        db,
        worker.user_id,
        "New Customer Review",
        f"You received a {payload.rating}★ review for booking {booking.reference_code}.",
        "review",
        "/worker",
    )
    db.commit()
    return {"id": rev.id, "rating": rev.rating, "worker_rating_avg": worker.rating_avg}


# -------------------- Messages --------------------
@messages_router.get("/{booking_id}")
def list_messages(
    booking_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    _ensure_booking_access(booking, current_user)
    msgs = db.query(Message).filter(Message.booking_id == booking_id).order_by(Message.created_at.asc()).all()
    users_map = {
        u.id: (u.full_name, u.role)
        for u in db.query(User).filter(User.id.in_({m.sender_user_id for m in msgs} | {current_user.id})).all()
    }
    return [
        {
            "id": m.id,
            "sender_user_id": m.sender_user_id,
            "sender_name": users_map.get(m.sender_user_id, ("User", ""))[0],
            "sender_role": users_map.get(m.sender_user_id, ("", ""))[1],
            "content": m.content,
            "is_mine": m.sender_user_id == current_user.id,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in msgs
    ]


@messages_router.post("", status_code=status.HTTP_201_CREATED)
def send_message(
    payload: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == payload.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    _ensure_booking_access(booking, current_user)
    msg = Message(booking_id=booking.id, sender_user_id=current_user.id, content=payload.content.strip())
    db.add(msg)

    recipient_id = None
    if current_user.role == "customer" and booking.worker:
        recipient_id = booking.worker.user_id
    elif current_user.role == "worker" and booking.customer:
        recipient_id = booking.customer.user_id
    if recipient_id:
        notify_user(
            db,
            recipient_id,
            f"New message on {booking.reference_code}",
            payload.content.strip()[:120],
            "message",
            f"/{'worker' if current_user.role == 'customer' else 'customer'}/bookings/{booking.id}",
        )
    db.commit()
    db.refresh(msg)
    return {
        "id": msg.id,
        "content": msg.content,
        "sender_user_id": msg.sender_user_id,
        "sender_name": current_user.full_name,
        "is_mine": True,
        "created_at": msg.created_at.isoformat() if msg.created_at else None,
    }


# -------------------- Notifications --------------------
@notifications_router.get("")
def list_notifications(
    unread_only: bool = Query(False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Notification).filter(Notification.user_id == current_user.id)
    if unread_only:
        q = q.filter(Notification.is_read.is_(False))
    items = q.order_by(Notification.created_at.desc()).limit(50).all()
    unread_count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read.is_(False))
        .count()
    )
    return {
        "unread_count": unread_count,
        "items": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "notification_type": n.notification_type,
                "link": n.link,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in items
        ],
    }


@notifications_router.post("/{notification_id}/read")
def mark_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = db.query(Notification).filter(Notification.id == notification_id, Notification.user_id == current_user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    db.commit()
    return {"id": n.id, "is_read": True}


@notifications_router.post("/read-all")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(Notification.user_id == current_user.id, Notification.is_read.is_(False)).update(
        {"is_read": True}
    )
    db.commit()
    return {"message": "All notifications marked as read."}
