"""Shared backend helpers: audit logs, notifications, booking state guard, file validation."""
import os
import re
import uuid
from datetime import date
from pathlib import Path
from typing import Iterable, Optional

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import (
    AuditLog,
    Booking,
    BookingStatusHistory,
    Notification,
    WorkerProfile,
)

BOOKING_TRANSITIONS = {
    "REQUESTED": {"MATCHING", "OFFERED", "ACCEPTED", "CANCELLED"},
    "MATCHING": {"OFFERED", "ACCEPTED", "CANCELLED"},
    "OFFERED": {"ACCEPTED", "MATCHING", "CANCELLED"},
    "ACCEPTED": {"IN_PROGRESS", "DISPUTED", "CANCELLED"},
    "IN_PROGRESS": {"COMPLETION_REVIEW", "DISPUTED"},
    "COMPLETION_REVIEW": {"COMPLETED", "DISPUTED"},
    "DISPUTED": {"COMPLETED", "CANCELLED"},
    "COMPLETED": set(),
    "CANCELLED": set(),
}

ACTIVE_BOOKING_STATUSES = {"OFFERED", "ACCEPTED", "IN_PROGRESS", "COMPLETION_REVIEW"}


def log_audit(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    actor_user_id: Optional[str] = None,
    actor_role: str = "system",
    details: Optional[dict] = None,
) -> AuditLog:
    entry = AuditLog(
        actor_user_id=actor_user_id,
        actor_role=actor_role,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details or {},
    )
    db.add(entry)
    return entry


def notify_user(
    db: Session,
    user_id: str,
    title: str,
    message: str,
    notification_type: str = "info",
    link: Optional[str] = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        notification_type=notification_type,
        link=link,
    )
    db.add(notif)
    return notif


def generate_booking_reference() -> str:
    return f"GC-{date.today().year}-{uuid.uuid4().hex[:6].upper()}"


def transition_booking_status(
    db: Session,
    booking: Booking,
    new_status: str,
    actor_user_id: Optional[str] = None,
    note: str = "",
) -> None:
    allowed = BOOKING_TRANSITIONS.get(booking.status, set())
    if new_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot transition booking from '{booking.status}' to '{new_status}'.",
        )
    old_status = booking.status
    booking.status = new_status
    db.add(
        BookingStatusHistory(
            booking_id=booking.id,
            from_status=old_status,
            to_status=new_status,
            changed_by_user_id=actor_user_id,
            note=note,
        )
    )


def has_schedule_conflict(
    db: Session,
    worker_id: str,
    scheduled_date: date,
    scheduled_time: str,
    exclude_booking_id: Optional[str] = None,
) -> bool:
    """Server-side double-booking prevention for a worker at a given date and time slot."""
    query = db.query(Booking).filter(
        Booking.worker_id == worker_id,
        Booking.scheduled_date == scheduled_date,
        Booking.scheduled_time == scheduled_time,
        Booking.status.in_(ACTIVE_BOOKING_STATUSES),
    )
    if exclude_booking_id:
        query = query.filter(Booking.id != exclude_booking_id)
    return query.first() is not None


def calculate_worker_profile_completion(worker: WorkerProfile) -> int:
    score = 20  # base account
    if worker.headline:
        score += 10
    if worker.bio and len(worker.bio) >= 20:
        score += 10
    if worker.locality:
        score += 10
    if worker.service_areas:
        score += 10
    if worker.skills:
        score += 15
    if worker.availability_slots:
        score += 10
    if worker.certificates:
        score += 10
    if worker.portfolio_items:
        score += 5
    return min(100, score)


def _safe_ext(filename: str) -> str:
    ext = Path(filename or "").suffix.lower()
    if re.fullmatch(r"\.[a-z0-9]{2,5}", ext):
        return ext
    return ".bin"


async def save_validated_upload(
    file: UploadFile,
    subfolder: str,
    allowed_types: Optional[Iterable[str]] = None,
) -> tuple[str, str]:
    """Validate file MIME type and size, persist to local uploads directory.

    Returns (relative_url, absolute_path).
    """
    allowed = set(allowed_types or settings.ALLOWED_IMAGE_TYPES)
    content_type = (file.content_type or "").lower()
    if content_type not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{content_type}'. Allowed: {', '.join(sorted(allowed))}",
        )
    data = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(data) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(data) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    safe_sub = re.sub(r"[^a-zA-Z0-9_-]", "", subfolder) or "general"
    target_dir = Path(settings.UPLOAD_DIR) / safe_sub
    os.makedirs(target_dir, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}{_safe_ext(file.filename or '')}"
    abs_path = target_dir / stored_name
    abs_path.write_bytes(data)
    rel_url = f"/api/files/{safe_sub}/{stored_name}"
    return rel_url, str(abs_path)
