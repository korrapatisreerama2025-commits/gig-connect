"""Marketplace routers: /api/services, /api/workers, /api/customers, /api/matching."""
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.ai.matching_engine import recommend_workers
from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import (
    CustomerProfile,
    Review,
    ServiceCategory,
    ServiceRequest,
    User,
    WorkerAvailability,
    WorkerProfile,
    WorkerSkill,
)
from app.services.common import (
    calculate_worker_profile_completion,
    log_audit,
    notify_user,
    save_validated_upload,
)

services_router = APIRouter(prefix="/api/services", tags=["Services"])
workers_router = APIRouter(prefix="/api/workers", tags=["Workers"])
customers_router = APIRouter(prefix="/api/customers", tags=["Customers"])
matching_router = APIRouter(prefix="/api/matching", tags=["Matching"])


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    slug: str = Field(..., min_length=2, max_length=100)
    description: str = ""
    icon: str = "wrench"
    base_rate: float = Field(300.0, gt=0)


class ServiceRequestCreate(BaseModel):
    category_id: str
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5)
    locality: str = Field(..., min_length=2, max_length=120)
    address: str = ""
    preferred_date: date
    preferred_time: str = "10:00"
    urgency: str = Field("normal", pattern="^(low|normal|urgent)$")
    image_urls: List[str] = []


class WorkerProfileUpdate(BaseModel):
    headline: Optional[str] = None
    bio: Optional[str] = None
    locality: Optional[str] = None
    district: Optional[str] = None
    service_areas: Optional[List[str]] = None
    experience_years: Optional[int] = Field(None, ge=0, le=60)
    hourly_rate: Optional[float] = Field(None, gt=0)
    is_available: Optional[bool] = None
    portfolio_items: Optional[List[dict]] = None


class WorkerSkillCreate(BaseModel):
    category_id: str
    skill_name: str = Field(..., min_length=2, max_length=100)
    proficiency_level: str = Field("intermediate", pattern="^(beginner|intermediate|advanced|certified)$")
    years_experience: int = Field(1, ge=0, le=60)


class AvailabilitySlotCreate(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6)
    start_time: str = "09:00"
    end_time: str = "18:00"


class CustomerProfileUpdate(BaseModel):
    locality: Optional[str] = None
    village_or_town: Optional[str] = None
    district: Optional[str] = None
    address: Optional[str] = None


class MatchRequest(BaseModel):
    category_id: str
    locality: str
    preferred_date: Optional[date] = None
    preferred_time: Optional[str] = None
    customer_lat: Optional[float] = None
    customer_lon: Optional[float] = None
    limit: int = Field(8, ge=1, le=20)


def _serialize_worker(w: WorkerProfile, include_reviews: bool = False, db: Session | None = None) -> dict:
    data = {
        "id": w.id,
        "user_id": w.user_id,
        "full_name": w.user.full_name if w.user else "Worker",
        "email": w.user.email if w.user else "",
        "phone": w.user.phone if w.user else None,
        "avatar_url": w.user.avatar_url if w.user else None,
        "headline": w.headline,
        "bio": w.bio,
        "locality": w.locality,
        "district": w.district,
        "service_areas": w.service_areas or [],
        "latitude": w.latitude,
        "longitude": w.longitude,
        "experience_years": w.experience_years,
        "hourly_rate": w.hourly_rate,
        "is_available": w.is_available,
        "verification_status": w.verification_status,
        "rating_avg": round(w.rating_avg, 2),
        "rating_count": w.rating_count,
        "completed_jobs": w.completed_jobs,
        "certificates": w.certificates or [],
        "portfolio_items": w.portfolio_items or [],
        "profile_completion": w.profile_completion,
        "skills": [
            {
                "id": s.id,
                "category_id": s.category_id,
                "category_name": s.category.name if s.category else "",
                "skill_name": s.skill_name,
                "proficiency_level": s.proficiency_level,
                "years_experience": s.years_experience,
            }
            for s in w.skills
        ],
        "availability_slots": [
            {
                "id": a.id,
                "day_of_week": a.day_of_week,
                "start_time": a.start_time,
                "end_time": a.end_time,
                "is_active": a.is_active,
            }
            for a in w.availability_slots
        ],
    }
    if include_reviews and db is not None:
        revs = db.query(Review).filter(Review.worker_id == w.id).order_by(Review.created_at.desc()).limit(15).all()
        data["reviews"] = [
            {
                "id": r.id,
                "rating": r.rating,
                "comment": r.comment,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in revs
        ]
    return data


# -------------------- Services --------------------
@services_router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(ServiceCategory).filter(ServiceCategory.is_active.is_(True)).order_by(ServiceCategory.name.asc()).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "description": c.description,
            "icon": c.icon,
            "base_rate": c.base_rate,
            "is_active": c.is_active,
        }
        for c in cats
    ]


@services_router.post("/categories", status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if db.query(ServiceCategory).filter(or_(ServiceCategory.name == payload.name, ServiceCategory.slug == payload.slug)).first():
        raise HTTPException(status_code=409, detail="Category name or slug already exists.")
    cat = ServiceCategory(**payload.model_dump())
    db.add(cat)
    db.flush()
    log_audit(db, "category.created", "service_category", cat.id, admin.id, admin.role, {"name": cat.name})
    db.commit()
    db.refresh(cat)
    return cat


@services_router.delete("/categories/{category_id}")
def delete_category(
    category_id: str,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    cat = db.query(ServiceCategory).filter(ServiceCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Service category not found.")
    cat.is_active = False
    log_audit(db, "category.deactivated", "service_category", cat.id, admin.id, admin.role)
    db.commit()
    return {"message": "Category deactivated."}


@services_router.post("/upload-image")
async def upload_service_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    rel_url, _ = await save_validated_upload(file, "service_requests", settings.ALLOWED_IMAGE_TYPES)
    return {"url": rel_url, "filename": file.filename}


@services_router.post("/requests", status_code=status.HTTP_201_CREATED)
def create_service_request(
    payload: ServiceRequestCreate,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    profile = current_user.customer_profile
    if not profile:
        raise HTTPException(status_code=400, detail="Customer profile not found.")
    cat = db.query(ServiceCategory).filter(ServiceCategory.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Service category not found.")

    sr = ServiceRequest(
        customer_id=profile.id,
        category_id=cat.id,
        title=payload.title,
        description=payload.description,
        locality=payload.locality,
        address=payload.address,
        preferred_date=payload.preferred_date,
        preferred_time=payload.preferred_time,
        urgency=payload.urgency,
        image_urls=payload.image_urls,
        status="open",
    )
    db.add(sr)
    db.commit()
    db.refresh(sr)
    return {
        "id": sr.id,
        "title": sr.title,
        "category_id": sr.category_id,
        "locality": sr.locality,
        "preferred_date": sr.preferred_date.isoformat(),
        "preferred_time": sr.preferred_time,
        "status": sr.status,
    }


@services_router.get("/requests/mine")
def my_service_requests(
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    profile = current_user.customer_profile
    if not profile:
        return []
    items = (
        db.query(ServiceRequest)
        .filter(ServiceRequest.customer_id == profile.id)
        .order_by(ServiceRequest.created_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "title": r.title,
            "description": r.description,
            "category_id": r.category_id,
            "category_name": r.category.name if r.category else "",
            "locality": r.locality,
            "preferred_date": r.preferred_date.isoformat(),
            "preferred_time": r.preferred_time,
            "urgency": r.urgency,
            "status": r.status,
            "image_urls": r.image_urls,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in items
    ]


# -------------------- Workers --------------------
@workers_router.get("")
def search_workers(
    category_id: Optional[str] = Query(None),
    locality: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    available_only: bool = Query(False),
    min_rating: float = Query(0.0, ge=0, le=5),
    verified_only: bool = Query(False),
    lat: Optional[float] = Query(None),
    lon: Optional[float] = Query(None),
    radius_km: Optional[float] = Query(None, gt=0),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    from app.ai.matching_engine import _haversine_km

    query = db.query(WorkerProfile).join(User, User.id == WorkerProfile.user_id).filter(User.is_active.is_(True))
    if available_only:
        query = query.filter(WorkerProfile.is_available.is_(True))
    if verified_only:
        query = query.filter(WorkerProfile.verification_status == "verified")
    if min_rating > 0:
        query = query.filter(WorkerProfile.rating_avg >= min_rating)
    if locality:
        like_loc = f"%{locality.strip()}%"
        query = query.filter(or_(WorkerProfile.locality.ilike(like_loc), WorkerProfile.district.ilike(like_loc)))
    if search:
        like_s = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.full_name.ilike(like_s),
                WorkerProfile.headline.ilike(like_s),
                WorkerProfile.locality.ilike(like_s),
            )
        )
    if category_id:
        worker_ids = [
            row[0]
            for row in db.query(WorkerSkill.worker_id).filter(WorkerSkill.category_id == category_id).distinct().all()
        ]
        query = query.filter(WorkerProfile.id.in_(worker_ids))

    all_workers = query.order_by(WorkerProfile.rating_avg.desc(), WorkerProfile.completed_jobs.desc()).all()
    serialized = []
    for w in all_workers:
        item = _serialize_worker(w)
        if lat is not None and lon is not None and w.latitude is not None and w.longitude is not None:
            dist = round(_haversine_km(lat, lon, w.latitude, w.longitude), 1)
            item["distance_km"] = dist
            if radius_km is not None and dist > radius_km:
                continue
        serialized.append(item)

    if lat is not None and lon is not None:
        serialized.sort(key=lambda x: (x.get("distance_km") is None, x.get("distance_km") or 999999))

    total = len(serialized)
    start = (page - 1) * page_size
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": serialized[start : start + page_size],
    }


@workers_router.get("/me/profile")
def get_my_worker_profile(
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    if not w:
        raise HTTPException(status_code=404, detail="Worker profile not found.")
    return _serialize_worker(w, include_reviews=True, db=db)


@workers_router.put("/me/profile")
def update_my_worker_profile(
    payload: WorkerProfileUpdate,
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    if not w:
        raise HTTPException(status_code=404, detail="Worker profile not found.")
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(w, field, val)
    w.profile_completion = calculate_worker_profile_completion(w)
    db.commit()
    db.refresh(w)
    return _serialize_worker(w)


@workers_router.post("/me/skills", status_code=status.HTTP_201_CREATED)
def add_my_skill(
    payload: WorkerSkillCreate,
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    cat = db.query(ServiceCategory).filter(ServiceCategory.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Service category not found.")
    skill = WorkerSkill(worker_id=w.id, **payload.model_dump())
    db.add(skill)
    db.flush()
    w.profile_completion = calculate_worker_profile_completion(w)
    db.commit()
    return {"id": skill.id, "skill_name": skill.skill_name, "category_name": cat.name}


@workers_router.delete("/me/skills/{skill_id}")
def delete_my_skill(
    skill_id: str,
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    skill = db.query(WorkerSkill).filter(WorkerSkill.id == skill_id, WorkerSkill.worker_id == w.id).first()
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found.")
    db.delete(skill)
    db.flush()
    w.profile_completion = calculate_worker_profile_completion(w)
    db.commit()
    return {"message": "Skill removed."}


@workers_router.post("/me/availability", status_code=status.HTTP_201_CREATED)
def add_my_availability(
    payload: AvailabilitySlotCreate,
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    existing = (
        db.query(WorkerAvailability)
        .filter(
            WorkerAvailability.worker_id == w.id,
            WorkerAvailability.day_of_week == payload.day_of_week,
            WorkerAvailability.start_time == payload.start_time,
            WorkerAvailability.end_time == payload.end_time,
        )
        .first()
    )
    if existing:
        existing.is_active = True
        db.commit()
        return {"id": existing.id, "day_of_week": existing.day_of_week, "start_time": existing.start_time, "end_time": existing.end_time}
    slot = WorkerAvailability(worker_id=w.id, **payload.model_dump(), is_active=True)
    db.add(slot)
    db.flush()
    w.profile_completion = calculate_worker_profile_completion(w)
    db.commit()
    return {"id": slot.id, "day_of_week": slot.day_of_week, "start_time": slot.start_time, "end_time": slot.end_time}


@workers_router.delete("/me/availability/{slot_id}")
def delete_my_availability(
    slot_id: str,
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    slot = (
        db.query(WorkerAvailability)
        .filter(WorkerAvailability.id == slot_id, WorkerAvailability.worker_id == w.id)
        .first()
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Availability slot not found.")
    db.delete(slot)
    db.flush()
    w.profile_completion = calculate_worker_profile_completion(w)
    db.commit()
    return {"message": "Availability slot removed."}


@workers_router.post("/me/certificates")
async def upload_certificate(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    w = current_user.worker_profile
    rel_url, _ = await save_validated_upload(file, "certificates", settings.ALLOWED_DOC_TYPES)
    certs = list(w.certificates or [])
    certs.append({"filename": file.filename, "url": rel_url})
    w.certificates = certs
    w.profile_completion = calculate_worker_profile_completion(w)
    db.commit()
    return {"certificates": w.certificates}


@workers_router.get("/{worker_id}")
def get_worker_detail(worker_id: str, db: Session = Depends(get_db)):
    w = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Worker not found.")
    return _serialize_worker(w, include_reviews=True, db=db)


# -------------------- Customers --------------------
@customers_router.get("/me/profile")
def get_my_customer_profile(current_user: User = Depends(require_roles("customer"))):
    p = current_user.customer_profile
    if not p:
        raise HTTPException(status_code=404, detail="Customer profile not found.")
    return {
        "id": p.id,
        "user_id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "phone": current_user.phone,
        "preferred_language": current_user.preferred_language,
        "locality": p.locality,
        "village_or_town": p.village_or_town,
        "district": p.district,
        "address": p.address,
        "favorite_worker_ids": [w.id for w in p.favorites],
    }


@customers_router.put("/me/profile")
def update_my_customer_profile(
    payload: CustomerProfileUpdate,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    p = current_user.customer_profile
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(p, field, val)
    db.commit()
    return {"message": "Customer profile updated.", "locality": p.locality}


@customers_router.get("/me/favorites")
def list_favorites(current_user: User = Depends(require_roles("customer"))):
    p = current_user.customer_profile
    return [_serialize_worker(w) for w in (p.favorites if p else [])]


@customers_router.post("/me/favorites/{worker_id}")
def toggle_favorite(
    worker_id: str,
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    p = current_user.customer_profile
    w = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Worker not found.")
    if w in p.favorites:
        p.favorites.remove(w)
        saved = False
    else:
        p.favorites.append(w)
        saved = True
        notify_user(db, w.user_id, "Profile saved", "A customer bookmarked your profile.", "info", "/worker")
    db.commit()
    return {"worker_id": worker_id, "saved": saved}


# -------------------- Matching --------------------
@matching_router.post("/recommend")
def get_recommendations(
    payload: MatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = recommend_workers(
        db=db,
        category_id=payload.category_id,
        locality=payload.locality,
        preferred_date=payload.preferred_date,
        preferred_time=payload.preferred_time,
        customer_lat=payload.customer_lat,
        customer_lon=payload.customer_lon,
        limit=payload.limit,
    )
    log_audit(
        db,
        "matching.evaluated",
        "service_category",
        payload.category_id,
        current_user.id,
        current_user.role,
        {"locality": payload.locality, "result_count": len(result["recommendations"])},
    )
    db.commit()
    return result
