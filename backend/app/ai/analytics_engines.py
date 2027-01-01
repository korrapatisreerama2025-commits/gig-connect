"""Modular analytics engines: Opportunity Equity Audit, Welfare Early-Warning,
Skill-Gap Diagnostics, and Transparent Baseline Demand Forecasting.
"""
from collections import defaultdict
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.models.entities import (
    AssessmentAttempt,
    Booking,
    Dispute,
    JobOffer,
    LearningResource,
    LocalityDemand,
    OpportunityAnalytics,
    ServiceCategory,
    WelfareAlert,
    WorkerProfile,
)


def _gini(values: list[float]) -> float:
    clean = sorted(max(0.0, float(v)) for v in values)
    n = len(clean)
    total = sum(clean)
    if n == 0 or total == 0:
        return 0.0
    cum = 0.0
    for i, val in enumerate(clean, start=1):
        cum += i * val
    return round((2 * cum) / (n * total) - (n + 1) / n, 3)


def compute_opportunity_equity_report(db: Session) -> dict:
    """Compute explainable fairness indicators across workers without labeling low counts as poor performance."""
    workers = db.query(WorkerProfile).all()
    offers = db.query(JobOffer).all()
    bookings = db.query(Booking).all()
    categories = {c.id: c.name for c in db.query(ServiceCategory).all()}

    offers_by_worker = defaultdict(int)
    accepted_by_worker = defaultdict(int)
    for o in offers:
        offers_by_worker[o.worker_id] += 1
        if o.status == "accepted":
            accepted_by_worker[o.worker_id] += 1

    completed_by_worker = defaultdict(int)
    earnings_by_worker = defaultdict(float)
    by_category = defaultdict(lambda: {"jobs": 0, "earnings": 0.0})
    by_locality = defaultdict(lambda: {"jobs": 0, "workers": 0})

    for b in bookings:
        by_category[categories.get(b.category_id, "Other")]["jobs"] += 1
        by_locality[b.locality]["jobs"] += 1
        if b.status == "COMPLETED" and b.worker_id:
            completed_by_worker[b.worker_id] += 1
            earnings_by_worker[b.worker_id] += float(b.agreed_amount or 0.0)
            by_category[categories.get(b.category_id, "Other")]["earnings"] += float(b.agreed_amount or 0.0)

    worker_rows = []
    for w in workers:
        if not w.user:
            continue
        by_locality[w.locality]["workers"] += 1
        offered = offers_by_worker[w.id]
        accepted = accepted_by_worker[w.id]
        completed = completed_by_worker[w.id] or w.completed_jobs
        earnings = round(earnings_by_worker[w.id], 2)
        avg_val = round(earnings / completed, 2) if completed > 0 and earnings > 0 else 0.0
        worker_rows.append(
            {
                "worker_id": w.id,
                "name": w.user.full_name,
                "locality": w.locality,
                "is_available": w.is_available,
                "skills": [s.category.name for s in w.skills if s.category],
                "jobs_offered": offered,
                "jobs_accepted": accepted,
                "jobs_completed": completed,
                "total_earnings": earnings,
                "avg_job_value": avg_val,
                "context_note": (
                    "Worker is currently marked unavailable; fewer offers may reflect self-selected availability."
                    if not w.is_available
                    else (
                        "Lower offer count detected relative to peers — review locality demand and skill eligibility before acting."
                        if offered == 0
                        else "Within normal cooperative distribution window."
                    )
                ),
            }
        )

    earnings_list = [r["total_earnings"] for r in worker_rows]
    offers_list = [r["jobs_offered"] for r in worker_rows]
    gini_earnings = _gini(earnings_list)
    gini_offers = _gini(offers_list)
    fairness_score = round(max(0.0, (1.0 - (gini_earnings * 0.5 + gini_offers * 0.5))) * 100, 1)

    imbalances = []
    avg_offers = (sum(offers_list) / len(offers_list)) if offers_list else 0.0
    for r in worker_rows:
        if r["is_available"] and avg_offers >= 1 and r["jobs_offered"] < avg_offers * 0.4:
            imbalances.append(
                {
                    "worker_id": r["worker_id"],
                    "worker_name": r["name"],
                    "reason": (
                        f"Received {r['jobs_offered']} offers compared to cooperative average {avg_offers:.1f}. "
                        "Consider checking locality demand, skill tags, and availability settings rather than assuming underperformance."
                    ),
                }
            )

    historical_rows = (
        db.query(OpportunityAnalytics)
        .order_by(OpportunityAnalytics.period_label.asc())
        .all()
    )
    monthly_map = defaultdict(lambda: {"period": "", "offers": 0, "completed": 0, "earnings": 0.0})
    for h in historical_rows:
        monthly_map[h.period_label]["period"] = h.period_label
        monthly_map[h.period_label]["offers"] += h.jobs_offered
        monthly_map[h.period_label]["completed"] += h.jobs_completed
        monthly_map[h.period_label]["earnings"] = round(monthly_map[h.period_label]["earnings"] + h.total_earnings, 2)

    return {
        "fairness_index_percent": fairness_score,
        "offer_gini": gini_offers,
        "earnings_gini": gini_earnings,
        "average_offers_per_worker": round(avg_offers, 2),
        "interpretation_note": (
            "Lower job counts do NOT imply poor worker performance. Always interpret distribution alongside "
            "worker availability, skill eligibility, locality demand, and customer preferences."
        ),
        "workers": sorted(worker_rows, key=lambda x: -x["jobs_completed"]),
        "by_category": [{"category": k, **v} for k, v in by_category.items()],
        "by_locality": [{"locality": k, **v} for k, v in by_locality.items()],
        "monthly_trend": list(monthly_map.values()),
        "potential_imbalances": imbalances,
    }


def scan_welfare_early_warnings(db: Session) -> list[WelfareAlert]:
    """Generate explainable operational welfare alerts requiring human admin review.

    Never makes medical or psychological diagnoses and never triggers automatic penalties.
    """
    workers = db.query(WorkerProfile).all()
    created: list[WelfareAlert] = []
    recent_cutoff = datetime.now(timezone.utc) - timedelta(days=30)

    for w in workers:
        if not w.user:
            continue

        recent_offers = (
            db.query(JobOffer)
            .filter(JobOffer.worker_id == w.id, JobOffer.created_at >= recent_cutoff)
            .count()
        )
        cancelled_bookings = (
            db.query(Booking)
            .filter(Booking.worker_id == w.id, Booking.status == "CANCELLED")
            .count()
        )
        open_disputes = (
            db.query(Dispute)
            .join(Booking, Booking.id == Dispute.booking_id)
            .filter(Booking.worker_id == w.id, Dispute.status.in_(["open", "investigating", "awaiting_info"]))
            .count()
        )

        # Avoid duplicate open alerts of the same type
        def _maybe_create(alert_type: str, severity: str, reason: str, data: dict, action: str):
            existing = (
                db.query(WelfareAlert)
                .filter(
                    WelfareAlert.worker_id == w.id,
                    WelfareAlert.alert_type == alert_type,
                    WelfareAlert.review_status.in_(["open", "under_review"]),
                )
                .first()
            )
            if existing:
                return
            alert = WelfareAlert(
                worker_id=w.id,
                alert_type=alert_type,
                severity=severity,
                reason=reason,
                indicator_data=data,
                recommended_action=action,
                review_status="open",
            )
            db.add(alert)
            created.append(alert)

        if w.is_available and recent_offers == 0:
            _maybe_create(
                alert_type="opportunity_gap",
                severity="medium",
                reason=(
                    f"Potential opportunity gap detected: {w.user.full_name} is marked available "
                    "but has received no suitable job offers in the last 30 days."
                ),
                data={"recent_offers_30d": recent_offers, "locality": w.locality},
                recommended_action=(
                    "Human review: verify service area tags, skill profile completeness, and "
                    "inform worker about high-demand nearby localities or micro-learning options."
                ),
            )
        if cancelled_bookings >= 2:
            _maybe_create(
                alert_type="cancellation_exposure",
                severity="low",
                reason=(
                    f"Elevated cancellation exposure: {cancelled_bookings} cancelled bookings "
                    f"associated with {w.user.full_name}. Review whether travel/timing friction is occurring."
                ),
                data={"cancelled_bookings": cancelled_bookings},
                recommended_action="Check in with worker regarding schedule feasibility and locality travel distance.",
            )
        if open_disputes > 0:
            _maybe_create(
                alert_type="unresolved_dispute",
                severity="high",
                reason=(
                    f"Unresolved dispute exposure: {open_disputes} open case(s) require cooperative "
                    "administrator mediation."
                ),
                data={"open_disputes": open_disputes},
                recommended_action="Prioritize fair evidence review and communicate clearly with both parties.",
            )

    db.flush()
    return created


def compute_skill_gap_recommendations(db: Session, worker_id: str) -> dict:
    from app.models.entities import WorkerLearningProgress

    worker = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    attempts = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.worker_id == worker_id)
        .order_by(AssessmentAttempt.completed_at.desc())
        .all()
    )
    progress_rows = (
        db.query(WorkerLearningProgress)
        .filter(WorkerLearningProgress.worker_id == worker_id)
        .all()
    )
    completed_ids = {p.resource_id for p in progress_rows if p.status == "completed"}

    gap_tags = set()
    passed_count = 0
    avg_score = 0.0
    if attempts:
        avg_score = sum(a.score_percent for a in attempts) / len(attempts)
        passed_count = sum(1 for a in attempts if a.passed)
        for a in attempts:
            for g in (a.skill_gaps or []):
                if isinstance(g, str):
                    gap_tags.add(g.lower())

    resources = db.query(LearningResource).filter(LearningResource.is_active.is_(True)).all()
    total_modules = len(resources)
    completed_count = len([r for r in resources if r.id in completed_ids])
    learning_pct = round((completed_count / total_modules) * 100, 1) if total_modules else 0.0

    # Skill readiness score (60% assessment performance + 40% completed micro-learning)
    readiness = round(min(100.0, (avg_score * 0.6) + (learning_pct * 0.4)), 1)

    # Indicative rating & income growth estimates (transparent, non-guaranteed)
    hourly_rate = float(worker.hourly_rate if worker else 350.0)
    current_rating = float(worker.rating_avg if worker else 0.0)
    remaining_gaps = len(gap_tags)

    rating_lift = round(min(0.45, (completed_count * 0.06) + (passed_count * 0.08)), 2)
    projected_rating = round(min(5.0, (current_rating if current_rating > 0 else 4.0) + rating_lift), 2)

    # Conservative illustrative estimate: ~2 to 6 extra booked hours/month from higher trust/visibility
    extra_hours = round(min(10.0, (completed_count * 1.5) + (passed_count * 2.0)), 1)
    est_monthly_income_lift = round(extra_hours * hourly_rate, 0)

    badges_earned = []
    if attempts:
        badges_earned.append("Assessment Participant")
    if passed_count >= 1:
        badges_earned.append("Verified Skill Check")
    if completed_count >= 1:
        badges_earned.append("Active Learner")
    if completed_count >= 3:
        badges_earned.append("Safety & Quality Ready")
    if total_modules > 0 and completed_count == total_modules:
        badges_earned.append("Cooperative Master Learner")

    recommended = [r for r in resources if r.skill_tag.lower() in gap_tags]
    if not recommended:
        recommended = resources[:4]

    growth_steps = [
        {
            "step": 1,
            "title": "Take a Skill Assessment",
            "detail": f"{len(attempts)} attempt(s) completed • Avg score {avg_score:.0f}%" if attempts else "Identify your strongest trades and hidden gaps.",
            "done": len(attempts) > 0,
            "link": "/worker/assessments",
        },
        {
            "step": 2,
            "title": "Close Skill Gaps",
            "detail": f"{completed_count}/{total_modules} micro-learning lessons completed.",
            "done": completed_count >= 1,
            "link": "/worker/learning",
        },
        {
            "step": 3,
            "title": "Earn Cooperative Badges",
            "detail": f"{len(badges_earned)} badge(s) earned to build customer trust.",
            "done": len(badges_earned) >= 2,
            "link": "/worker/profile",
        },
        {
            "step": 4,
            "title": "Grow Ratings & Bookings",
            "detail": f"Indicative upside: +{rating_lift:.2f}★ trust & ~₹{est_monthly_income_lift:.0f}/mo potential.",
            "done": completed_count >= 3 and passed_count >= 1,
            "link": "/worker/offers",
        },
    ]

    return {
        "identified_skill_gaps": sorted(gap_tags),
        "remaining_gap_count": remaining_gaps,
        "skill_readiness_score": readiness,
        "completed_modules_count": completed_count,
        "total_modules_count": total_modules,
        "completion_percent": learning_pct,
        "assessments_taken": len(attempts),
        "assessments_passed": passed_count,
        "current_rating": round(current_rating, 2),
        "estimated_rating_lift": rating_lift,
        "projected_rating": projected_rating,
        "estimated_monthly_income_lift": est_monthly_income_lift,
        "hourly_rate": hourly_rate,
        "badges_earned": badges_earned,
        "growth_steps": growth_steps,
        "estimate_disclaimer": (
            "Projected rating and income upside are illustrative cooperative estimates based on your "
            "completed learning modules, assessment progress, and hourly rate — actual earnings depend "
            "on locality demand, customer reviews, and availability."
        ),
        "recommended_resources": [
            {
                "id": r.id,
                "title": r.title,
                "description": r.description,
                "content_type": r.content_type,
                "skill_tag": r.skill_tag,
                "language": r.language,
                "duration_minutes": r.duration_minutes,
                "difficulty": r.difficulty,
                "content_body": r.content_body,
                "learning_objectives": r.learning_objectives,
                "completed": r.id in completed_ids,
                "match_reason": (
                    f"Targeted to close your '{r.skill_tag}' gap from your recent assessment."
                    if r.skill_tag.lower() in gap_tags
                    else "Recommended foundational module to raise customer satisfaction and trust."
                ),
            }
            for r in recommended
        ],
    }


def compute_demand_forecast(db: Session) -> dict:
    """Transparent moving-average baseline forecast grouped by locality and category."""
    rows = db.query(LocalityDemand).order_by(LocalityDemand.period_label.asc()).all()
    categories = {c.id: c.name for c in db.query(ServiceCategory).all()}

    by_locality = defaultdict(list)
    by_period = defaultdict(lambda: {"period": "", "requests": 0, "fulfilled": 0, "unfulfilled": 0})
    by_cat = defaultdict(int)

    for r in rows:
        by_locality[r.locality].append(r)
        by_period[r.period_label]["period"] = r.period_label
        by_period[r.period_label]["requests"] += r.request_count
        by_period[r.period_label]["fulfilled"] += r.fulfilled_count
        by_period[r.period_label]["unfulfilled"] += r.unfulfilled_count
        by_cat[categories.get(r.category_id, "General")] += r.request_count

    locality_summaries = []
    for loc, items in by_locality.items():
        recent = items[-3:]
        avg_req = sum(i.request_count for i in recent) / max(1, len(recent))
        trend = 0.0
        if len(recent) >= 2:
            trend = (recent[-1].request_count - recent[0].request_count) / max(1, len(recent) - 1)
        forecast = max(0.0, round(avg_req + 0.5 * trend, 1))
        total_unfulfilled = sum(i.unfulfilled_count for i in items)
        latest_workers = recent[-1].available_workers if recent else 1
        suggested_workers = max(latest_workers, int(round(forecast / 8)) + (1 if total_unfulfilled > 2 else 0))

        lat = next((i.latitude for i in items if i.latitude is not None), 17.385)
        lon = next((i.longitude for i in items if i.longitude is not None), 78.4867)
        confidence = "moderate" if len(items) >= 3 else "low (limited history)"

        locality_summaries.append(
            {
                "locality": loc,
                "historical_requests": sum(i.request_count for i in items),
                "fulfilled_requests": sum(i.fulfilled_count for i in items),
                "unfulfilled_requests": total_unfulfilled,
                "available_workers": latest_workers,
                "forecast_next_month": forecast,
                "suggested_worker_capacity": suggested_workers,
                "confidence": confidence,
                "latitude": lat,
                "longitude": lon,
            }
        )

    return {
        "model_note": (
            "Transparent baseline forecast using 3-period moving average with dampened linear trend. "
            "Estimates are indicative planning aids, not guaranteed future demand."
        ),
        "monthly_totals": list(by_period.values()),
        "top_categories": sorted(
            [{"category": k, "requests": v} for k, v in by_cat.items()],
            key=lambda x: -x["requests"],
        ),
        "localities": sorted(locality_summaries, key=lambda x: -x["forecast_next_month"]),
    }
