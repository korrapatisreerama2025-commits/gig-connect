"""Explainable weighted worker recommendation engine.

Ethical guardrails:
- Uses ONLY job-relevant operational attributes (skills, category, distance, availability,
  experience, customer rating, current active workload).
- NEVER uses sensitive personal characteristics.
- NEVER penalizes workers for declining previous job offers.
"""
import math
from datetime import date
from typing import Optional

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import Booking, ServiceCategory, WorkerProfile
from app.services.common import ACTIVE_BOOKING_STATUSES


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def recommend_workers(
    db: Session,
    category_id: str,
    locality: str,
    preferred_date: Optional[date] = None,
    preferred_time: Optional[str] = None,
    customer_lat: Optional[float] = None,
    customer_lon: Optional[float] = None,
    limit: int = 8,
) -> dict:
    category = db.query(ServiceCategory).filter(ServiceCategory.id == category_id).first()
    cat_name = category.name if category else "selected service"

    workers = (
        db.query(WorkerProfile)
        .filter(WorkerProfile.verification_status.in_(["verified", "pending"]))
        .all()
    )

    weights = {
        "skill": settings.MATCH_WEIGHT_SKILL,
        "distance": settings.MATCH_WEIGHT_DISTANCE,
        "availability": settings.MATCH_WEIGHT_AVAILABILITY,
        "experience": settings.MATCH_WEIGHT_EXPERIENCE,
        "rating": settings.MATCH_WEIGHT_RATING,
        "workload": settings.MATCH_WEIGHT_WORKLOAD,
    }

    target_locality = (locality or "").strip().lower()
    ranked = []

    for w in workers:
        if not w.user or not w.user.is_active:
            continue

        # 1. Skill match (0..1)
        matching_skills = [s for s in w.skills if s.category_id == category_id]
        if matching_skills:
            prof_map = {"beginner": 0.65, "intermediate": 0.80, "advanced": 0.92, "certified": 1.0}
            skill_score = max(prof_map.get(s.proficiency_level, 0.75) for s in matching_skills)
        else:
            skill_score = 0.0

        # Skip completely unrelated workers unless pool is tiny
        if skill_score == 0.0:
            continue

        # 2. Distance / locality match (0..1)
        dist_km = None
        if (
            customer_lat is not None
            and customer_lon is not None
            and w.latitude is not None
            and w.longitude is not None
        ):
            dist_km = round(_haversine_km(customer_lat, customer_lon, w.latitude, w.longitude), 1)
            distance_score = max(0.1, 1.0 - min(dist_km, 25.0) / 25.0)
        else:
            w_loc = (w.locality or "").strip().lower()
            areas = [a.strip().lower() for a in (w.service_areas or [])]
            if target_locality and (target_locality == w_loc or target_locality in areas):
                distance_score = 1.0
            elif target_locality and any(target_locality in a or a in target_locality for a in areas + [w_loc] if a):
                distance_score = 0.8
            else:
                distance_score = 0.45

        # 3. Availability score (0..1) — zero penalty for past declines
        has_conflict = False
        if preferred_date and preferred_time:
            conflict = (
                db.query(Booking)
                .filter(
                    Booking.worker_id == w.id,
                    Booking.scheduled_date == preferred_date,
                    Booking.scheduled_time == preferred_time,
                    Booking.status.in_(ACTIVE_BOOKING_STATUSES),
                )
                .first()
            )
            has_conflict = conflict is not None

        if has_conflict:
            availability_score = 0.0
        elif w.is_available:
            availability_score = 1.0
        else:
            availability_score = 0.25

        # 4. Experience score (0..1, saturates around 10 years)
        experience_score = min(1.0, (w.experience_years or 0) / 10.0)

        # 5. Customer rating score (0..1, neutral baseline 0.7 for new workers so they aren't starved)
        if w.rating_count > 0:
            rating_score = min(1.0, max(0.0, w.rating_avg / 5.0))
        else:
            rating_score = 0.72

        # 6. Workload fairness score (0..1, favors workers with fewer currently active jobs)
        active_jobs = (
            db.query(Booking)
            .filter(Booking.worker_id == w.id, Booking.status.in_(ACTIVE_BOOKING_STATUSES))
            .count()
        )
        workload_score = max(0.2, 1.0 - (active_jobs * 0.2))

        total_score = (
            weights["skill"] * skill_score
            + weights["distance"] * distance_score
            + weights["availability"] * availability_score
            + weights["experience"] * experience_score
            + weights["rating"] * rating_score
            + weights["workload"] * workload_score
        )
        match_pct = round(total_score * 100, 1)

        reasons = [f"has {cat_name.lower()} skills"]
        if distance_score >= 0.8:
            reasons.append(
                f"is {dist_km} km away" if dist_km is not None else f"serves {locality or w.locality}"
            )
        if availability_score == 1.0:
            reasons.append("is available on your selected date" if preferred_date else "is currently available")
        elif has_conflict:
            reasons.append("already has a booking at that exact slot")
        if w.rating_count > 0 and w.rating_avg >= 4.2:
            reasons.append(f"holds a {w.rating_avg:.1f}★ rating")
        if active_jobs <= 1:
            reasons.append("has open cooperative workload capacity")

        explanation = (
            f"Recommended because {w.user.full_name} " + ", ".join(reasons[:-1])
            + (f" and {reasons[-1]}." if len(reasons) > 1 else ".")
        )

        ranked.append(
            {
                "worker_id": w.id,
                "user_id": w.user.id,
                "full_name": w.user.full_name,
                "headline": w.headline,
                "locality": w.locality,
                "hourly_rate": w.hourly_rate,
                "experience_years": w.experience_years,
                "rating_avg": round(w.rating_avg, 2),
                "rating_count": w.rating_count,
                "completed_jobs": w.completed_jobs,
                "verification_status": w.verification_status,
                "is_available": w.is_available and not has_conflict,
                "active_jobs": active_jobs,
                "distance_km": dist_km,
                "match_score": match_pct,
                "score_breakdown": {
                    "skill": round(skill_score * 100, 1),
                    "distance": round(distance_score * 100, 1),
                    "availability": round(availability_score * 100, 1),
                    "experience": round(experience_score * 100, 1),
                    "rating": round(rating_score * 100, 1),
                    "workload_fairness": round(workload_score * 100, 1),
                },
                "explanation": explanation,
                "skills": [s.skill_name for s in matching_skills],
            }
        )

    ranked.sort(key=lambda x: (-x["match_score"], x["active_jobs"]))
    return {
        "category_name": cat_name,
        "weights_used": weights,
        "fairness_policy": (
            "Recommendations exclude sensitive personal characteristics and never penalize "
            "workers for declining unsuitable job offers. Lower active workload receives a fairness boost."
        ),
        "recommendations": ranked[:limit],
    }
