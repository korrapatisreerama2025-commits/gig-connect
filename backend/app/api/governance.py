"""Governance, analytics, welfare, demand forecasting, and admin routers."""
import csv
import io
from collections import defaultdict
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.analytics_engines import (
    compute_demand_forecast,
    compute_opportunity_equity_report,
    scan_welfare_early_warnings,
)
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import (
    AuditLog,
    Booking,
    CustomerProfile,
    Dispute,
    ServiceCategory,
    ServiceRequest,
    User,
    WelfareAlert,
    WorkerProfile,
)
from app.services.common import log_audit, notify_user
from app.services.integrations import get_integrations_status

analytics_router = APIRouter(prefix="/api/analytics", tags=["Analytics"])
welfare_router = APIRouter(prefix="/api/welfare", tags=["Worker Welfare"])
demand_router = APIRouter(prefix="/api/demand", tags=["Demand Forecasting"])
admin_router = APIRouter(prefix="/api/admin", tags=["Administration"])


class VerifyWorkerPayload(BaseModel):
    verification_status: str = Field(..., pattern="^(verified|pending|rejected)$")
    notes: str = ""


class ToggleUserStatusPayload(BaseModel):
    is_active: bool


class WelfareReviewPayload(BaseModel):
    review_status: str = Field(..., pattern="^(open|under_review|resolved|dismissed)$")
    admin_notes: str = ""


class BroadcastNotificationPayload(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=5)
    target_role: str = Field("all", pattern="^(all|customer|worker)$")


# -------------------- Analytics --------------------
@analytics_router.get("/overview")
def admin_overview(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    total_customers = db.query(CustomerProfile).count()
    total_workers = db.query(WorkerProfile).count()
    active_workers = db.query(WorkerProfile).filter(WorkerProfile.is_available.is_(True)).count()
    pending_verifications = db.query(WorkerProfile).filter(WorkerProfile.verification_status == "pending").count()
    bookings = db.query(Booking).all()
    categories = {c.id: c.name for c in db.query(ServiceCategory).all()}

    completed_jobs = sum(1 for b in bookings if b.status == "COMPLETED")
    cancelled_jobs = sum(1 for b in bookings if b.status == "CANCELLED")
    pending_requests = sum(1 for b in bookings if b.status in {"REQUESTED", "MATCHING", "OFFERED"})
    open_disputes = db.query(Dispute).filter(Dispute.status.in_(["open", "investigating", "awaiting_info"])).count()
    open_welfare = db.query(WelfareAlert).filter(WelfareAlert.review_status.in_(["open", "under_review"])).count()
    total_volume = round(sum(float(b.agreed_amount or 0.0) for b in bookings if b.status == "COMPLETED"), 2)

    monthly = defaultdict(lambda: {"month": "", "bookings": 0, "completed": 0, "revenue": 0.0})
    cat_dist = defaultdict(int)
    for b in bookings:
        month_key = b.scheduled_date.strftime("%Y-%m") if b.scheduled_date else "Unknown"
        monthly[month_key]["month"] = month_key
        monthly[month_key]["bookings"] += 1
        if b.status == "COMPLETED":
            monthly[month_key]["completed"] += 1
            monthly[month_key]["revenue"] = round(monthly[month_key]["revenue"] + float(b.agreed_amount or 0.0), 2)
        cat_dist[categories.get(b.category_id, "Other")] += 1

    return {
        "kpis": {
            "total_users": total_customers + total_workers + db.query(User).filter(User.role == "admin").count(),
            "total_customers": total_customers,
            "total_workers": total_workers,
            "active_workers": active_workers,
            "pending_verifications": pending_verifications,
            "total_bookings": len(bookings),
            "pending_requests": pending_requests,
            "completed_jobs": completed_jobs,
            "cancelled_jobs": cancelled_jobs,
            "open_disputes": open_disputes,
            "open_welfare_alerts": open_welfare,
            "total_transaction_volume": total_volume,
            "open_service_requests": db.query(ServiceRequest).filter(ServiceRequest.status == "open").count(),
        },
        "monthly_bookings": sorted(monthly.values(), key=lambda x: x["month"]),
        "category_distribution": [{"name": k, "value": v} for k, v in sorted(cat_dist.items(), key=lambda x: -x[1])],
        "data_notice": "Includes seeded demonstration records for university project evaluation.",
    }


@analytics_router.get("/equity")
def opportunity_equity(
    current_user: User = Depends(require_roles("admin", "worker")),
    db: Session = Depends(get_db),
):
    report = compute_opportunity_equity_report(db)
    if current_user.role == "worker" and current_user.worker_profile:
        wid = current_user.worker_profile.id
        own = next((r for r in report["workers"] if r["worker_id"] == wid), None)
        return {
            "fairness_index_percent": report["fairness_index_percent"],
            "average_offers_per_worker": report["average_offers_per_worker"],
            "interpretation_note": report["interpretation_note"],
            "my_stats": own,
            "by_category": report["by_category"],
            "monthly_trend": report["monthly_trend"],
        }
    return report


@analytics_router.get("/export/bookings-csv")
def export_bookings_csv(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    bookings = db.query(Booking).order_by(Booking.created_at.desc()).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Reference", "Category", "Customer", "Worker", "Locality", "Date", "Time", "Amount", "Status"])
    for b in bookings:
        writer.writerow(
            [
                b.reference_code,
                b.category.name if b.category else "",
                b.customer.user.full_name if b.customer and b.customer.user else "",
                b.worker.user.full_name if b.worker and b.worker.user else "",
                b.locality,
                b.scheduled_date.isoformat() if b.scheduled_date else "",
                b.scheduled_time,
                round(b.agreed_amount or 0.0, 2),
                b.status,
            ]
        )
    log_audit(db, "report.bookings_csv_exported", "report", None, admin.id, admin.role)
    db.commit()
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=gig_connect_bookings.csv"},
    )


@analytics_router.get("/export/equity-csv")
def export_equity_csv(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    report = compute_opportunity_equity_report(db)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Worker", "Locality", "Available", "Jobs Offered", "Jobs Accepted", "Jobs Completed", "Total Earnings", "Context Note"])
    for w in report["workers"]:
        writer.writerow(
            [
                w["name"],
                w["locality"],
                w["is_available"],
                w["jobs_offered"],
                w["jobs_accepted"],
                w["jobs_completed"],
                w["total_earnings"],
                w["context_note"],
            ]
        )
    log_audit(db, "report.equity_csv_exported", "report", None, admin.id, admin.role)
    db.commit()
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=gig_connect_equity_audit.csv"},
    )


# -------------------- Welfare Early-Warning --------------------
@welfare_router.get("/alerts")
def list_welfare_alerts(
    current_user: User = Depends(require_roles("admin", "worker")),
    db: Session = Depends(get_db),
):
    q = db.query(WelfareAlert)
    if current_user.role == "worker":
        q = q.filter(WelfareAlert.worker_id == current_user.worker_profile.id)
    alerts = q.order_by(WelfareAlert.created_at.desc()).all()
    workers_map = {
        w.id: (w.user.full_name if w.user else "Worker", w.locality)
        for w in db.query(WorkerProfile).all()
    }
    return {
        "disclaimer": (
            "Operational indicators only — NOT medical or psychological diagnoses. "
            "No automatic employment or payment actions are taken; human admin review is required."
        ),
        "items": [
            {
                "id": a.id,
                "worker_id": a.worker_id,
                "worker_name": workers_map.get(a.worker_id, ("Worker", ""))[0],
                "locality": workers_map.get(a.worker_id, ("", ""))[1],
                "alert_type": a.alert_type,
                "severity": a.severity,
                "reason": a.reason,
                "indicator_data": a.indicator_data,
                "recommended_action": a.recommended_action,
                "review_status": a.review_status,
                "admin_notes": a.admin_notes,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in alerts
        ],
    }


@welfare_router.post("/scan")
def run_welfare_scan(
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    new_alerts = scan_welfare_early_warnings(db)
    log_audit(db, "welfare.scan_run", "welfare_alert", None, admin.id, admin.role, {"created_count": len(new_alerts)})
    db.commit()
    return {"created_count": len(new_alerts), "message": f"Welfare scan completed ({len(new_alerts)} new alert(s))."}


@welfare_router.put("/alerts/{alert_id}")
def review_welfare_alert(
    alert_id: str,
    payload: WelfareReviewPayload,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    alert = db.query(WelfareAlert).filter(WelfareAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Welfare alert not found.")
    alert.review_status = payload.review_status
    alert.admin_notes = payload.admin_notes
    alert.reviewed_by_user_id = admin.id
    log_audit(db, f"welfare.{payload.review_status}", "welfare_alert", alert.id, admin.id, admin.role)
    db.commit()
    return {"id": alert.id, "review_status": alert.review_status, "admin_notes": alert.admin_notes}


# -------------------- Demand Forecasting --------------------
@demand_router.get("/forecast")
def demand_forecast(
    current_user: User = Depends(require_roles("admin", "worker")),
    db: Session = Depends(get_db),
):
    return compute_demand_forecast(db)


# -------------------- Admin Management --------------------
@admin_router.get("/users")
def list_all_users(
    role: Optional[str] = Query(None),
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    q = db.query(User)
    if role:
        q = q.filter(User.role == role)
    users = q.order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "phone": u.phone,
            "role": u.role,
            "is_active": u.is_active,
            "is_verified": u.is_verified,
            "locality": (
                u.worker_profile.locality
                if u.worker_profile
                else (u.customer_profile.locality if u.customer_profile else "HQ")
            ),
            "verification_status": u.worker_profile.verification_status if u.worker_profile else None,
            "worker_profile_id": u.worker_profile.id if u.worker_profile else None,
            "certificates": (u.worker_profile.certificates or []) if u.worker_profile else [],
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@admin_router.put("/users/{user_id}/status")
def toggle_user_status(
    user_id: str,
    payload: ToggleUserStatusPayload,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found.")
    if u.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own administrator account.")
    u.is_active = payload.is_active
    log_audit(db, "user.status_updated", "user", u.id, admin.id, admin.role, {"is_active": payload.is_active})
    db.commit()
    return {"id": u.id, "is_active": u.is_active}


@admin_router.put("/workers/{worker_id}/verify")
def verify_worker(
    worker_id: str,
    payload: VerifyWorkerPayload,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    w = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Worker profile not found.")
    w.verification_status = payload.verification_status
    w.verification_notes = payload.notes
    if w.user:
        w.user.is_verified = payload.verification_status == "verified"
        notify_user(
            db,
            w.user.id,
            f"Verification {payload.verification_status.title()}",
            payload.notes or f"Your cooperative verification status is now '{payload.verification_status}'.",
            "verification",
            "/worker/profile",
        )
    log_audit(
        db,
        f"worker.verification_{payload.verification_status}",
        "worker_profile",
        w.id,
        admin.id,
        admin.role,
        {"notes": payload.notes},
    )
    db.commit()
    return {"worker_id": w.id, "verification_status": w.verification_status}


@admin_router.get("/audit-logs")
def get_audit_logs(
    limit: int = Query(100, ge=1, le=500),
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    users_map = {u.id: u.full_name for u in db.query(User).all()}
    return [
        {
            "id": l.id,
            "actor_name": users_map.get(l.actor_user_id, "System"),
            "actor_role": l.actor_role,
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "details": l.details,
            "created_at": l.created_at.isoformat() if l.created_at else None,
        }
        for l in logs
    ]


@admin_router.post("/notifications/broadcast")
def broadcast_notification(
    payload: BroadcastNotificationPayload,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    q = db.query(User).filter(User.is_active.is_(True))
    if payload.target_role != "all":
        q = q.filter(User.role == payload.target_role)
    targets = q.all()
    for t in targets:
        notify_user(db, t.id, payload.title, payload.message, "announcement")
    log_audit(
        db,
        "notification.broadcast",
        "notification",
        None,
        admin.id,
        admin.role,
        {"target_role": payload.target_role, "recipients": len(targets)},
    )
    db.commit()
    return {"sent_count": len(targets)}


@admin_router.get("/integrations")
def integrations_status(current_user: User = Depends(get_current_user)):
    return get_integrations_status()
