"""Trust & AI quotation routers: /api/proof-of-work, /api/disputes, /api/quotations, /api/files."""
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.visual_estimator import generate_preliminary_quotation
from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import (
    Booking,
    Dispute,
    DisputeAction,
    ProofOfWork,
    Quotation,
    QuotationItem,
    ServiceCategory,
    User,
)
from app.services.common import (
    log_audit,
    notify_user,
    save_validated_upload,
    transition_booking_status,
)

proof_router = APIRouter(prefix="/api/proof-of-work", tags=["Proof of Work"])
disputes_router = APIRouter(prefix="/api/disputes", tags=["Disputes"])
quotations_router = APIRouter(prefix="/api/quotations", tags=["Quotations"])
files_router = APIRouter(prefix="/api/files", tags=["Files"])


class DisputeCreate(BaseModel):
    booking_id: str
    reason: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10)
    evidence_urls: List[str] = []


class DisputeActionPayload(BaseModel):
    status: str = Field(..., pattern="^(open|investigating|awaiting_info|resolved|closed)$")
    notes: str = Field(..., min_length=2)
    resolution_summary: Optional[str] = None
    booking_outcome: Optional[str] = Field(None, pattern="^(COMPLETED|CANCELLED)$")


class QuotationReviewPayload(BaseModel):
    estimated_labor: Optional[float] = Field(None, ge=0)
    estimated_materials: Optional[float] = Field(None, ge=0)
    additional_charges: Optional[float] = Field(None, ge=0)
    status: str = Field("approved", pattern="^(approved|shared|rejected)$")


# -------------------- Proof of Work --------------------
@proof_router.post("", status_code=status.HTTP_201_CREATED)
async def submit_proof(
    booking_id: str = Form(...),
    completion_notes: str = Form(""),
    before_image: Optional[UploadFile] = File(None),
    after_image: Optional[UploadFile] = File(None),
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    worker = current_user.worker_profile
    booking = db.query(Booking).filter(Booking.id == booking_id, Booking.worker_id == worker.id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found or not assigned to you.")
    if booking.status not in {"ACCEPTED", "IN_PROGRESS", "COMPLETION_REVIEW"}:
        raise HTTPException(status_code=400, detail=f"Cannot submit proof for booking in status '{booking.status}'.")

    before_urls = []
    after_urls = []
    flags = []

    if before_image and before_image.filename:
        url, _ = await save_validated_upload(before_image, "proof", settings.ALLOWED_IMAGE_TYPES)
        before_urls.append(url)
    else:
        flags.append("No before-work photo uploaded; admin/customer may request clarification.")

    if after_image and after_image.filename:
        url, _ = await save_validated_upload(after_image, "proof", settings.ALLOWED_IMAGE_TYPES)
        after_urls.append(url)
    else:
        flags.append("No after-work photo uploaded; visual confirmation is incomplete.")

    proof = ProofOfWork(
        booking_id=booking.id,
        worker_id=worker.id,
        before_image_urls=before_urls,
        after_image_urls=after_urls,
        completion_notes=completion_notes,
        ai_check_flags=flags,
        review_status="pending_review",
    )
    db.add(proof)

    if booking.status == "ACCEPTED":
        transition_booking_status(db, booking, "IN_PROGRESS", current_user.id, "Work started.")
    if booking.status == "IN_PROGRESS":
        transition_booking_status(db, booking, "COMPLETION_REVIEW", current_user.id, "Proof of work submitted.")

    notify_user(
        db,
        booking.customer.user_id,
        "Proof of Work Submitted",
        f"Review the completed work evidence for booking {booking.reference_code} and confirm completion.",
        "proof",
        f"/customer/bookings/{booking.id}",
    )
    log_audit(db, "proof.submitted", "booking", booking.id, current_user.id, current_user.role)
    db.commit()
    db.refresh(proof)
    return {
        "id": proof.id,
        "booking_id": proof.booking_id,
        "before_image_urls": proof.before_image_urls,
        "after_image_urls": proof.after_image_urls,
        "completion_notes": proof.completion_notes,
        "ai_check_flags": proof.ai_check_flags,
        "booking_status": booking.status,
    }


@proof_router.get("/booking/{booking_id}")
def get_booking_proofs(
    booking_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if current_user.role == "customer" and booking.customer_id != current_user.customer_profile.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this evidence.")
    if current_user.role == "worker" and booking.worker_id != current_user.worker_profile.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this evidence.")
    return [
        {
            "id": p.id,
            "before_image_urls": p.before_image_urls,
            "after_image_urls": p.after_image_urls,
            "completion_notes": p.completion_notes,
            "ai_check_flags": p.ai_check_flags,
            "review_status": p.review_status,
            "submitted_at": p.submitted_at.isoformat() if p.submitted_at else None,
        }
        for p in booking.proofs
    ]


# -------------------- Disputes --------------------
@disputes_router.post("", status_code=status.HTTP_201_CREATED)
def raise_dispute(
    payload: DisputeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == payload.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    allowed = (
        current_user.role == "admin"
        or (current_user.role == "customer" and booking.customer_id == current_user.customer_profile.id)
        or (current_user.role == "worker" and booking.worker_id == current_user.worker_profile.id)
    )
    if not allowed:
        raise HTTPException(status_code=403, detail="Not authorized to raise a dispute on this booking.")

    dispute = Dispute(
        booking_id=booking.id,
        raised_by_user_id=current_user.id,
        reason=payload.reason,
        description=payload.description,
        evidence_urls=payload.evidence_urls,
        status="open",
    )
    db.add(dispute)
    db.flush()

    db.add(
        DisputeAction(
            dispute_id=dispute.id,
            actor_user_id=current_user.id,
            action_type="opened",
            notes=payload.reason,
        )
    )

    if booking.status in {"ACCEPTED", "IN_PROGRESS", "COMPLETION_REVIEW"}:
        transition_booking_status(db, booking, "DISPUTED", current_user.id, f"Dispute opened: {payload.reason}")

    # Notify admins
    admins = db.query(User).filter(User.role == "admin").all()
    for a in admins:
        notify_user(
            db,
            a.id,
            "New Dispute Raised",
            f"Booking {booking.reference_code}: {payload.reason}",
            "dispute",
            "/admin/disputes",
        )
    log_audit(db, "dispute.created", "dispute", dispute.id, current_user.id, current_user.role)
    db.commit()
    db.refresh(dispute)
    return {"id": dispute.id, "booking_id": dispute.booking_id, "status": dispute.status, "reason": dispute.reason}


@disputes_router.get("")
def list_disputes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Dispute)
    if current_user.role != "admin":
        q = q.filter(Dispute.raised_by_user_id == current_user.id)
    items = q.order_by(Dispute.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "booking_id": d.booking_id,
            "booking_ref": d.booking.reference_code if d.booking else "",
            "booking_title": d.booking.title if d.booking else "",
            "raised_by_user_id": d.raised_by_user_id,
            "reason": d.reason,
            "description": d.description,
            "evidence_urls": d.evidence_urls,
            "status": d.status,
            "resolution_summary": d.resolution_summary,
            "created_at": d.created_at.isoformat() if d.created_at else None,
            "resolved_at": d.resolved_at.isoformat() if d.resolved_at else None,
            "actions": [
                {
                    "id": act.id,
                    "action_type": act.action_type,
                    "notes": act.notes,
                    "created_at": act.created_at.isoformat() if act.created_at else None,
                }
                for act in sorted(d.actions, key=lambda x: x.created_at)
            ],
        }
        for d in items
    ]


@disputes_router.post("/{dispute_id}/actions")
def act_on_dispute(
    dispute_id: str,
    payload: DisputeActionPayload,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    dispute = db.query(Dispute).filter(Dispute.id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found.")

    dispute.status = payload.status
    dispute.assigned_admin_id = admin.id
    if payload.resolution_summary:
        dispute.resolution_summary = payload.resolution_summary
    if payload.status in {"resolved", "closed"}:
        dispute.resolved_at = datetime.now(timezone.utc)
        if payload.booking_outcome and dispute.booking.status == "DISPUTED":
            transition_booking_status(
                db, dispute.booking, payload.booking_outcome, admin.id, f"Dispute resolved: {payload.notes}"
            )
            if payload.booking_outcome == "COMPLETED" and dispute.booking.worker:
                dispute.booking.worker.completed_jobs = (dispute.booking.worker.completed_jobs or 0) + 1

    db.add(
        DisputeAction(
            dispute_id=dispute.id,
            actor_user_id=admin.id,
            action_type=payload.status,
            notes=payload.notes,
        )
    )
    notify_user(
        db,
        dispute.raised_by_user_id,
        f"Dispute {payload.status.replace('_', ' ').title()}",
        payload.resolution_summary or payload.notes,
        "dispute",
        f"/customer/bookings/{dispute.booking_id}",
    )
    log_audit(db, f"dispute.{payload.status}", "dispute", dispute.id, admin.id, admin.role)
    db.commit()
    return {"id": dispute.id, "status": dispute.status, "resolution_summary": dispute.resolution_summary}


# -------------------- AI-Assisted Quotations --------------------
@quotations_router.post("/estimate", status_code=status.HTTP_201_CREATED)
async def create_ai_estimate(
    category_id: str = Form(...),
    description: str = Form(...),
    urgency: str = Form("normal"),
    image: Optional[UploadFile] = File(None),
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    cat = db.query(ServiceCategory).filter(ServiceCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Service category not found.")

    rel_url = None
    abs_path = None
    if image and image.filename:
        rel_url, abs_path = await save_validated_upload(image, "quotations", settings.ALLOWED_IMAGE_TYPES)

    est = generate_preliminary_quotation(cat.slug, cat.name, description, abs_path, urgency)

    quote = Quotation(
        customer_id=current_user.customer_profile.id,
        category_id=cat.id,
        description=description,
        image_url=rel_url,
        estimated_labor=est["estimated_labor"],
        estimated_materials=est["estimated_materials"],
        additional_charges=est["additional_charges"],
        total_estimated=est["total_estimated"],
        assumptions=est["assumptions"],
        missing_info_questions=est["missing_info_questions"],
        uncertainty_note=est["uncertainty_note"],
        is_ai_preliminary=True,
        status="draft_pending_review",
        valid_until=est["valid_until"],
    )
    db.add(quote)
    db.flush()

    for item in est["items"]:
        db.add(QuotationItem(quotation_id=quote.id, **item))

    log_audit(db, "quotation.ai_estimated", "quotation", quote.id, current_user.id, current_user.role)
    db.commit()
    db.refresh(quote)
    return _serialize_quotation(quote, est.get("image_analysis"))


@quotations_router.get("")
def list_quotations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Quotation)
    if current_user.role == "customer":
        q = q.filter(Quotation.customer_id == current_user.customer_profile.id)
    items = q.order_by(Quotation.created_at.desc()).limit(50).all()
    return [_serialize_quotation(item) for item in items]


@quotations_router.put("/{quotation_id}/review")
def review_quotation(
    quotation_id: str,
    payload: QuotationReviewPayload,
    current_user: User = Depends(require_roles("worker", "admin")),
    db: Session = Depends(get_db),
):
    quote = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if not quote:
        raise HTTPException(status_code=404, detail="Quotation not found.")
    if payload.estimated_labor is not None:
        quote.estimated_labor = payload.estimated_labor
    if payload.estimated_materials is not None:
        quote.estimated_materials = payload.estimated_materials
    if payload.additional_charges is not None:
        quote.additional_charges = payload.additional_charges
    quote.total_estimated = round(quote.estimated_labor + quote.estimated_materials + quote.additional_charges, 2)
    quote.status = payload.status
    quote.approved_by_user_id = current_user.id
    log_audit(db, f"quotation.{payload.status}", "quotation", quote.id, current_user.id, current_user.role)
    db.commit()
    db.refresh(quote)
    return _serialize_quotation(quote)


def _serialize_quotation(q: Quotation, image_analysis: Optional[dict] = None) -> dict:
    return {
        "id": q.id,
        "category_id": q.category_id,
        "description": q.description,
        "image_url": q.image_url,
        "estimated_labor": q.estimated_labor,
        "estimated_materials": q.estimated_materials,
        "additional_charges": q.additional_charges,
        "total_estimated": q.total_estimated,
        "assumptions": q.assumptions,
        "missing_info_questions": q.missing_info_questions,
        "uncertainty_note": q.uncertainty_note,
        "is_ai_preliminary": q.is_ai_preliminary,
        "status": q.status,
        "valid_until": q.valid_until.isoformat() if q.valid_until else None,
        "image_analysis": image_analysis,
        "items": [
            {
                "item_type": i.item_type,
                "label": i.label,
                "quantity": i.quantity,
                "unit_price": i.unit_price,
                "line_total": i.line_total,
            }
            for i in q.items
        ],
        "created_at": q.created_at.isoformat() if q.created_at else None,
    }


# -------------------- Controlled Local File Serving --------------------
@files_router.get("/{subfolder}/{filename}")
def serve_uploaded_file(subfolder: str, filename: str):
    base = Path(settings.UPLOAD_DIR).resolve()
    target = (base / subfolder / filename).resolve()
    if not str(target).startswith(str(base)) or not target.is_file():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(target)
