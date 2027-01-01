"""Idempotent realistic demonstration seed data for GIG CONNECT."""
from datetime import date, datetime, timedelta, timezone

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.entities import (
    AdministratorProfile,
    Assessment,
    AssessmentAttempt,
    AssessmentOption,
    AssessmentQuestion,
    AuditLog,
    Booking,
    BookingStatusHistory,
    CustomerProfile,
    Dispute,
    DisputeAction,
    JobOffer,
    LearningResource,
    LocalityDemand,
    Message,
    Notification,
    OpportunityAnalytics,
    ProofOfWork,
    Quotation,
    QuotationItem,
    Review,
    ServiceCategory,
    ServiceRequest,
    User,
    WelfareAlert,
    WorkerAvailability,
    WorkerProfile,
    WorkerSkill,
)
from app.services.common import calculate_worker_profile_completion

CATEGORIES = [
    ("Electrical Services", "electrical", "Wiring, switches, MCBs, ceiling fans, and inverter maintenance.", "zap", 350.0),
    ("Plumbing", "plumbing", "Pipe leak repairs, tap fittings, bathroom fixtures, and tank cleaning.", "droplets", 400.0),
    ("Carpentry", "carpentry", "Door repairs, locks, wooden furniture, shelving, and cabinet fixes.", "hammer", 450.0),
    ("Painting", "painting", "Interior/exterior wall painting, putty touch-up, and waterproofing.", "paintbrush", 600.0),
    ("Cleaning", "cleaning", "Deep home cleaning, water tank sanitization, and post-repair cleanup.", "sparkles", 300.0),
    ("Gardening", "gardening", "Lawn care, kitchen garden setup, pruning, and irrigation checks.", "leaf", 280.0),
    ("Appliance Repair", "appliance-repair", "Cooler, fan, mixer, washing machine, and refrigerator servicing.", "cpu", 420.0),
    ("Masonry", "masonry", "Tile fixing, plaster patching, wall cracks, and small brick work.", "blocks", 500.0),
    ("Vehicle Repair", "vehicle-repair", "Two-wheeler servicing, puncture repair, and rural tractor diagnostics.", "car", 380.0),
    ("Other Local Services", "other-local", "General maintenance, shifting help, and seasonal farm-home tasks.", "wrench", 250.0),
]

LOCALITIES = [
    ("Madhapur", 17.4483, 78.3915),
    ("Gachibowli", 17.4401, 78.3489),
    ("Kukatpally", 17.4948, 78.3996),
    ("Secunderabad", 17.4399, 78.4983),
    ("LB Nagar", 17.3457, 78.5522),
    ("Banjara Hills", 17.4156, 78.4347),
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == "admin@gigconnect.coop").first():
            print("Seed data already present. Skipping.")
            return

        # 1. Categories
        cat_map: dict[str, ServiceCategory] = {}
        for name, slug, desc, icon, rate in CATEGORIES:
            c = ServiceCategory(name=name, slug=slug, description=desc, icon=icon, base_rate=rate, is_active=True)
            db.add(c)
            cat_map[slug] = c
        db.flush()

        # 2. Admin (1)
        admin_user = User(
            email="admin@gigconnect.coop",
            phone="+91-9000000001",
            full_name="Ananya Rao (Demo Admin)",
            password_hash=hash_password("Admin@123"),
            role="admin",
            preferred_language="en",
            is_verified=True,
        )
        db.add(admin_user)
        db.flush()
        db.add(AdministratorProfile(user_id=admin_user.id, region="Hyderabad Cooperative Hub"))

        # 3. Customers (5)
        customer_specs = [
            ("customer@gigconnect.coop", "Priya Reddy", "Madhapur", "en", 17.4483, 78.3915),
            ("suresh.c@gigconnect.coop", "Suresh Kumar", "Gachibowli", "te", 17.4401, 78.3489),
            ("meena.c@gigconnect.coop", "Meena Sharma", "Kukatpally", "hi", 17.4948, 78.3996),
            ("vikram.c@gigconnect.coop", "Vikram Naidu", "Secunderabad", "te", 17.4399, 78.4983),
            ("kavitha.c@gigconnect.coop", "Kavitha Devi", "LB Nagar", "en", 17.3457, 78.5522),
        ]
        customers: list[CustomerProfile] = []
        for idx, (email, name, loc, lang, lat, lon) in enumerate(customer_specs, start=1):
            u = User(
                email=email,
                phone=f"+91-984800010{idx}",
                full_name=name,
                password_hash=hash_password("Customer@123"),
                role="customer",
                preferred_language=lang,
                is_verified=True,
            )
            db.add(u)
            db.flush()
            cp = CustomerProfile(
                user_id=u.id,
                locality=loc,
                village_or_town=loc,
                district="Hyderabad",
                address=f"House {12 + idx}, Main Road, {loc}",
                latitude=lat,
                longitude=lon,
            )
            db.add(cp)
            customers.append(cp)
        db.flush()

        # 4. Workers (10)
        worker_specs = [
            ("worker@gigconnect.coop", "Ravi Kumar", "Madhapur", ["plumbing", "electrical"], "certified", 7, 420, "verified", 4.8, 12, 18, True),
            ("lakshmi.w@gigconnect.coop", "Lakshmi Narayana", "Gachibowli", ["electrical", "appliance-repair"], "advanced", 6, 380, "verified", 4.7, 9, 14, True),
            ("mahesh.w@gigconnect.coop", "Mahesh Goud", "Kukatpally", ["carpentry", "masonry"], "advanced", 8, 450, "verified", 4.6, 8, 15, True),
            ("sunita.w@gigconnect.coop", "Sunita Bai", "Madhapur", ["cleaning", "gardening"], "certified", 4, 300, "verified", 4.9, 10, 12, True),
            ("ramesh.w@gigconnect.coop", "Ramesh Yadav", "Secunderabad", ["plumbing", "masonry"], "intermediate", 5, 390, "verified", 4.4, 6, 9, True),
            ("farhan.w@gigconnect.coop", "Farhan Ahmed", "Gachibowli", ["vehicle-repair", "appliance-repair"], "advanced", 9, 410, "verified", 4.5, 7, 11, True),
            ("padma.w@gigconnect.coop", "Padma Kumari", "LB Nagar", ["painting", "cleaning"], "intermediate", 3, 460, "pending", 4.2, 2, 4, True),
            ("venkat.w@gigconnect.coop", "Venkatesh Rao", "Banjara Hills", ["electrical"], "intermediate", 4, 340, "pending", 0.0, 0, 1, True),
            ("arjun.w@gigconnect.coop", "Arjun Verma", "Kukatpally", ["carpentry", "painting"], "beginner", 2, 360, "verified", 4.1, 3, 5, False),
            ("srinivas.w@gigconnect.coop", "Srinivas Chary", "Madhapur", ["other-local", "gardening"], "intermediate", 5, 290, "verified", 4.3, 4, 6, True),
        ]
        workers: list[WorkerProfile] = []
        for idx, (email, name, loc, slugs, prof, exp, rate, vstat, ravg, rcnt, cjobs, avail) in enumerate(worker_specs, start=1):
            lat, lon = next((lt, ln) for l, lt, ln in LOCALITIES if l == loc)
            u = User(
                email=email,
                phone=f"+91-970100020{idx}",
                full_name=name,
                password_hash=hash_password("Worker@123"),
                role="worker",
                preferred_language="te" if idx % 2 == 0 else "en",
                is_verified=(vstat == "verified"),
            )
            db.add(u)
            db.flush()
            wp = WorkerProfile(
                user_id=u.id,
                headline=f"Experienced {cat_map[slugs[0]].name} Specialist",
                bio=f"Cooperative member serving {loc} and nearby villages with transparent pricing and quality workmanship.",
                locality=loc,
                district="Hyderabad",
                service_areas=[loc, "Madhapur" if loc != "Madhapur" else "Gachibowli"],
                latitude=lat + (idx * 0.004),
                longitude=lon + (idx * 0.003),
                experience_years=exp,
                hourly_rate=rate,
                is_available=avail,
                verification_status=vstat,
                rating_avg=ravg,
                rating_count=rcnt,
                completed_jobs=cjobs,
                certificates=[{"filename": "cooperative_safety_cert.pdf", "url": "#sample"}] if vstat == "verified" else [],
                portfolio_items=[{"title": f"{cat_map[slugs[0]].name} job in {loc}", "year": 2026}],
            )
            db.add(wp)
            db.flush()
            for sl in slugs:
                db.add(
                    WorkerSkill(
                        worker_id=wp.id,
                        category_id=cat_map[sl].id,
                        skill_name=cat_map[sl].name,
                        proficiency_level=prof,
                        years_experience=exp,
                    )
                )
            for dow in range(6):
                db.add(WorkerAvailability(worker_id=wp.id, day_of_week=dow, start_time="09:00", end_time="18:00"))
            db.flush()
            wp.profile_completion = calculate_worker_profile_completion(wp)
            workers.append(wp)
        db.flush()

        # 5. Service Requests & Bookings across statuses
        today = date.today()
        sr = ServiceRequest(
            customer_id=customers[0].id,
            category_id=cat_map["plumbing"].id,
            title="Kitchen sink PVC pipe leak",
            description="Water dripping steadily from the elbow joint underneath the kitchen sink.",
            locality="Madhapur",
            address="House 13, Main Road, Madhapur",
            preferred_date=today + timedelta(days=1),
            preferred_time="10:00",
            urgency="urgent",
            status="booked",
        )
        db.add(sr)
        db.flush()

        booking_specs = [
            ("GC-2026-1001", customers[0], workers[0], "plumbing", "Kitchen sink leak repair", "Madhapur", today - timedelta(days=18), "10:00", 2.0, 840.0, "COMPLETED"),
            ("GC-2026-1002", customers[1], workers[1], "electrical", "Ceiling fan & regulator fix", "Gachibowli", today - timedelta(days=12), "11:00", 1.5, 570.0, "COMPLETED"),
            ("GC-2026-1003", customers[2], workers[2], "carpentry", "Front door lock alignment", "Kukatpally", today - timedelta(days=9), "14:00", 2.0, 900.0, "COMPLETED"),
            ("GC-2026-1004", customers[3], workers[3], "cleaning", "Overhead water tank cleaning", "Secunderabad", today - timedelta(days=5), "09:00", 3.0, 900.0, "COMPLETED"),
            ("GC-2026-1005", customers[0], workers[0], "electrical", "Inverter wiring inspection", "Madhapur", today + timedelta(days=1), "10:00", 2.0, 840.0, "OFFERED"),
            ("GC-2026-1006", customers[1], workers[1], "appliance-repair", "Washing machine drain fix", "Gachibowli", today + timedelta(days=2), "15:00", 2.0, 760.0, "ACCEPTED"),
            ("GC-2026-1007", customers[4], workers[4], "plumbing", "Bathroom tap replacement", "LB Nagar", today, "12:00", 1.5, 585.0, "IN_PROGRESS"),
            ("GC-2026-1008", customers[2], workers[5], "vehicle-repair", "Two-wheeler tune-up", "Kukatpally", today - timedelta(days=1), "16:00", 2.0, 820.0, "COMPLETION_REVIEW"),
            ("GC-2026-1009", customers[3], workers[4], "masonry", "Courtyard tile patching", "Secunderabad", today - timedelta(days=3), "10:00", 3.0, 1170.0, "DISPUTED"),
            ("GC-2026-1010", customers[4], None, "painting", "Two-room wall touch-up", "LB Nagar", today + timedelta(days=4), "09:00", 4.0, 2400.0, "REQUESTED"),
            ("GC-2026-1011", customers[0], workers[6], "painting", "Gate repainting", "Madhapur", today - timedelta(days=25), "10:00", 2.0, 920.0, "CANCELLED"),
            ("GC-2026-1012", customers[1], workers[6], "cleaning", "Terrace post-rain cleanup", "Gachibowli", today - timedelta(days=20), "09:00", 2.0, 920.0, "CANCELLED"),
        ]
        bookings: list[Booking] = []
        for ref, cust, wrk, slug, title, loc, dt, tm, hrs, amt, st in booking_specs:
            b = Booking(
                reference_code=ref,
                service_request_id=sr.id if ref == "GC-2026-1001" else None,
                customer_id=cust.id,
                worker_id=wrk.id if wrk else None,
                category_id=cat_map[slug].id,
                title=title,
                description=f"Demo cooperative service booking for {title.lower()} in {loc}.",
                locality=loc,
                address=cust.address,
                scheduled_date=dt,
                scheduled_time=tm,
                estimated_hours=hrs,
                agreed_amount=amt,
                status=st,
                matching_explanation=f"Recommended based on {cat_map[slug].name.lower()} skills, availability, and locality match." if wrk else "",
            )
            db.add(b)
            db.flush()
            db.add(
                BookingStatusHistory(
                    booking_id=b.id,
                    from_status=None,
                    to_status=st,
                    note="Seeded demonstration booking.",
                )
            )
            if wrk and st in {"OFFERED", "ACCEPTED", "IN_PROGRESS", "COMPLETION_REVIEW", "COMPLETED"}:
                db.add(
                    JobOffer(
                        booking_id=b.id,
                        worker_id=wrk.id,
                        match_score=86.5,
                        match_explanation=b.matching_explanation,
                        offered_amount=amt,
                        status="pending" if st == "OFFERED" else "accepted",
                    )
                )
            bookings.append(b)

        # Reviews for completed bookings
        review_texts = [
            (5, "Prompt arrival, clean plumbing fix, and fair cooperative pricing."),
            (5, "Safely diagnosed the fan regulator fault and explained maintenance tips."),
            (4, "Door locks work smoothly now. Very polite and punctual."),
            (5, "Thorough tank sanitization and neat cleanup afterwards."),
        ]
        for idx in range(4):
            b = bookings[idx]
            db.add(
                Review(
                    booking_id=b.id,
                    customer_id=b.customer_id,
                    worker_id=b.worker_id,
                    rating=review_texts[idx][0],
                    comment=review_texts[idx][1],
                )
            )

        # Proof of work for completion review booking
        db.add(
            ProofOfWork(
                booking_id=bookings[7].id,
                worker_id=bookings[7].worker_id,
                before_image_urls=[],
                after_image_urls=[],
                completion_notes="Engine oil checked, spark plug cleaned, brakes adjusted and road-tested.",
                ai_check_flags=["Demo record: no image uploaded in seed data."],
                review_status="pending_review",
            )
        )

        # Messages
        db.add(Message(booking_id=bookings[5].id, sender_user_id=customers[1].user_id, content="Hello, please call once you reach Gachibowli junction."))
        db.add(Message(booking_id=bookings[5].id, sender_user_id=workers[1].user_id, content="Sure, I will arrive by 3:00 PM with spare hose fittings."))

        # Dispute (open)
        dispute = Dispute(
            booking_id=bookings[8].id,
            raised_by_user_id=customers[3].user_id,
            reason="Two tiles still slightly uneven after patching",
            description="Most of the courtyard patching looks solid, but two corner tiles wobble slightly when stepped on.",
            status="investigating",
        )
        db.add(dispute)
        db.flush()
        db.add(DisputeAction(dispute_id=dispute.id, actor_user_id=customers[3].user_id, action_type="opened", notes="Customer raised concern for cooperative mediation."))
        db.add(DisputeAction(dispute_id=dispute.id, actor_user_id=admin_user.id, action_type="investigating", notes="Requested before/after photos and follow-up visit schedule."))

        # AI Quotation sample
        q = Quotation(
            service_request_id=sr.id,
            customer_id=customers[0].id,
            category_id=cat_map["plumbing"].id,
            description="Kitchen sink elbow pipe leaking under cabinet.",
            estimated_labor=450.0,
            estimated_materials=380.0,
            additional_charges=50.0,
            total_estimated=880.0,
            assumptions=["Standard PVC pipe access under sink.", "Material costs reflect local cooperative averages."],
            missing_info_questions=["Is the leak active when the tap is closed?", "What pipe diameter is installed?"],
            uncertainty_note="PRELIMINARY AI-ASSISTED ESTIMATE ONLY. Human review required before official offer.",
            is_ai_preliminary=True,
            status="draft_pending_review",
            valid_until=today + timedelta(days=7),
        )
        db.add(q)
        db.flush()
        db.add(QuotationItem(quotation_id=q.id, item_type="labor", label="Pipe & joint repair labor", quantity=1, unit_price=450.0, line_total=450.0))
        db.add(QuotationItem(quotation_id=q.id, item_type="material", label="PVC elbow & sealant", quantity=1, unit_price=380.0, line_total=380.0))
        db.add(QuotationItem(quotation_id=q.id, item_type="fee", label="Cooperative visit charge", quantity=1, unit_price=50.0, line_total=50.0))

        # 6. Assessments & MCQ Question Bank
        assessment_defs = [
            (
                "Electrical Fundamentals & Safety",
                "Electrical Fundamentals",
                "electrical",
                [
                    ("Before inspecting a wall socket, what is the FIRST safety step?", "workplace-safety", "Always isolate the circuit at the main MCB/breaker.", [("Switch off the circuit breaker / MCB", True), ("Touch the wire with a wooden stick", False), ("Spray water to test grounding", False), ("Use a thicker fuse wire", False)]),
                    ("Which device protects households against earth leakage electric shock?", "electrical-safety", "An RCCB/ELCB trips when current leaks to earth.", [("RCCB / ELCB", True), ("Standard light switch", False), ("Voltage stabilizer dial", False), ("Copper busbar alone", False)]),
                    ("What does a multimeter continuity beep indicate?", "diagnostics", "Continuity confirms a closed low-resistance electrical path.", [("A complete electrical path", True), ("High mains voltage", False), ("Short circuit to neutral only", False), ("Battery needs replacement", False)]),
                ],
            ),
            (
                "Plumbing Basics & Water Hygiene",
                "Plumbing Basics",
                "plumbing",
                [
                    ("Which tape is standard for sealing threaded plumbing joints?", "pipe-fitting", "PTFE (Teflon) tape prevents thread seepage.", [("PTFE / Teflon thread seal tape", True), ("Paper masking tape", False), ("Electrical PVC tape", False), ("Double-sided foam tape", False)]),
                    ("What should you do before replacing a faulty compression valve?", "plumbing-safety", "Shut off the main supply and relieve line pressure.", [("Close the main supply valve", True), ("Keep all taps open at full pressure", False), ("Heat the PVC pipe with a flame", False), ("Apply paint around the joint", False)]),
                    ("What causes slow draining in most kitchen sink P-traps?", "diagnostics", "Grease and food debris accumulate inside the bend.", [("Grease and solid debris buildup", True), ("Too much Teflon tape", False), ("Cold outdoor weather", False), ("Over-tightened wall tile", False)]),
                ],
            ),
            (
                "Workplace Safety & Customer Service",
                "Workplace Safety",
                "other-local",
                [
                    ("When arriving at a customer home, what builds trust immediately?", "customer-service", "Greeting politely, showing cooperative ID, and confirming scope.", [("Confirming scope and pricing transparently", True), ("Starting work without asking", False), ("Leaving tools across the doorway", False), ("Refusing to explain replaced parts", False)]),
                    ("Which PPE is recommended while drilling masonry or sanding wood?", "workplace-safety", "Safety glasses and dust mask protect eyes and lungs.", [("Safety glasses and dust mask", True), ("Open sandals only", False), ("Loose scarf near the drill", False), ("No protection needed indoors", False)]),
                ],
            ),
        ]
        for title, topic, slug, q_list in assessment_defs:
            a = Assessment(
                category_id=cat_map[slug].id,
                title=title,
                topic=topic,
                description=f"Short cooperative skill check covering {topic.lower()} standards.",
                duration_minutes=10,
                passing_score=60,
            )
            db.add(a)
            db.flush()
            for idx, (qtext, tag, expl, opts) in enumerate(q_list):
                qobj = AssessmentQuestion(
                    assessment_id=a.id,
                    question_text=qtext,
                    skill_tag=tag,
                    explanation=expl,
                    order_index=idx,
                )
                db.add(qobj)
                db.flush()
                for otext, is_corr in opts:
                    db.add(AssessmentOption(question_id=qobj.id, option_text=otext, is_correct=is_corr))

        # 7. Curated Micro-Learning Resources (no invented external video links)
        resources = [
            ("Safe MCB & Earthing Checks", "Step-by-step checklist for isolating circuits and verifying safe domestic earthing.", "text", "electrical-safety", "en", 8, "1. Turn off the main breaker. 2. Verify zero voltage with a calibrated tester. 3. Inspect RCCB test button monthly. 4. Label circuits clearly for the household.", ["Identify RCCB purpose", "Follow lockout/isolation steps"], "beginner"),
            ("Leak-Free PVC & CPVC Jointing", "Clean solvent welding and PTFE threading techniques to stop repeat seepage.", "text", "pipe-fitting", "te", 10, "Dry-fit joints first, clean dust and moisture, apply even solvent cement, hold for 30 seconds, and allow curing before pressure testing.", ["Prevent thread leaks", "Cure solvent joints properly"], "beginner"),
            ("Transparent Customer Communication", "How cooperative members explain estimates, hidden issues, and proof of work clearly.", "audio", "customer-service", "hi", 6, "Always state what is included in the estimate, photograph before/after work, and explain any extra parts before replacing them.", ["Present clear estimates", "Avoid billing misunderstandings"], "beginner"),
            ("Personal Protective Equipment Essentials", "Choosing glasses, gloves, masks, and insulated footwear for daily rural service tasks.", "video", "workplace-safety", "en", 7, "Match PPE to the hazard: insulated gloves for wiring, eye protection for drilling, dust masks for masonry, and sturdy closed footwear.", ["Select task-appropriate PPE", "Maintain safe work zones"], "beginner"),
            ("Fast Fault Diagnostics Checklist", "Structured 5-minute triage before ordering spare parts.", "text", "diagnostics", "en", 9, "Observe symptoms, ask when the fault started, isolate power or water safely, test individual components, and document assumptions.", ["Reduce unnecessary replacements", "Improve first-visit fix rate"], "intermediate"),
        ]
        for title, desc, ctype, tag, lang, dur, body, objs, diff in resources:
            db.add(
                LearningResource(
                    title=title,
                    description=desc,
                    content_type=ctype,
                    skill_tag=tag,
                    language=lang,
                    duration_minutes=dur,
                    content_body=body,
                    learning_objectives=objs,
                    difficulty=diff,
                )
            )

        # 8. Historical Opportunity Analytics (last 4 months)
        months = ["2026-09", "2026-10", "2026-11", "2026-12"]
        for m_idx, period in enumerate(months):
            for w_idx, w in enumerate(workers[:6]):
                offered = 4 + ((m_idx + w_idx) % 4)
                accepted = max(2, offered - 1)
                completed = max(2, accepted - (1 if w_idx % 3 == 0 else 0))
                earnings = round(completed * (w.hourly_rate * 1.9), 2)
                db.add(
                    OpportunityAnalytics(
                        worker_id=w.id,
                        period_label=period,
                        jobs_offered=offered,
                        jobs_accepted=accepted,
                        jobs_completed=completed,
                        total_earnings=earnings,
                        avg_job_value=round(earnings / max(1, completed), 2),
                        equity_index=round(0.85 + ((w_idx % 3) * 0.05), 2),
                        context_note="Seeded historical demonstration metric.",
                    )
                )

        # 9. Welfare Alerts (sample explainable alerts)
        db.add(
            WelfareAlert(
                worker_id=workers[7].id,
                alert_type="opportunity_gap",
                severity="medium",
                reason="Potential opportunity gap detected: Venkatesh Rao is available but received 0 offers in the last 30 days.",
                indicator_data={"recent_offers_30d": 0, "locality": "Banjara Hills"},
                recommended_action="Human review: check locality demand, expand service area radius, and offer skill assessment onboarding.",
                review_status="open",
            )
        )
        db.add(
            WelfareAlert(
                worker_id=workers[6].id,
                alert_type="cancellation_exposure",
                severity="low",
                reason="Elevated cancellation exposure: 2 cancelled bookings recorded for Padma Kumari.",
                indicator_data={"cancelled_bookings": 2},
                recommended_action="Check in regarding travel distance and scheduling preferences.",
                review_status="under_review",
                admin_notes="Scheduled friendly phone check-in.",
            )
        )
        db.add(
            WelfareAlert(
                worker_id=workers[4].id,
                alert_type="unresolved_dispute",
                severity="high",
                reason="Unresolved dispute exposure: 1 open case requires cooperative administrator mediation.",
                indicator_data={"open_disputes": 1},
                recommended_action="Review customer complaint and proof of work evidence fairly.",
                review_status="open",
            )
        )

        # 10. Locality Demand History (for forecasting & heatmap)
        for m_idx, period in enumerate(months):
            for l_idx, (loc, lat, lon) in enumerate(LOCALITIES):
                for sl in ["plumbing", "electrical", "carpentry", "cleaning"]:
                    base = 8 + (l_idx % 3) * 5 + m_idx * 2
                    if sl in {"plumbing", "electrical"}:
                        base += 4
                    fulfilled = max(1, base - (2 if l_idx in {0, 4} else 1))
                    unfulfilled = base - fulfilled
                    db.add(
                        LocalityDemand(
                            locality=loc,
                            category_id=cat_map[sl].id,
                            period_label=period,
                            request_count=base,
                            fulfilled_count=fulfilled,
                            unfulfilled_count=unfulfilled,
                            available_workers=2 + (1 if l_idx < 3 else 0),
                            forecast_next_period=round(base * 1.1, 1),
                            confidence_note="Demonstration historical dataset.",
                            latitude=lat,
                            longitude=lon,
                        )
                    )

        db.flush()
        # 11. Notifications & Audit Log
        db.add(Notification(user_id=customers[0].user_id, title="Booking Confirmed", message="Your booking GC-2026-1001 is completed. Thank you for reviewing!", notification_type="booking", link="/customer/bookings"))
        db.add(Notification(user_id=workers[0].user_id, title="New Job Offer", message="Inverter wiring inspection offer (GC-2026-1005) awaits your response.", notification_type="offer", link="/worker/offers"))
        db.add(Notification(user_id=admin_user.id, title="2 Workers Pending Verification", message="Review profiles for Padma Kumari and Venkatesh Rao.", notification_type="admin", link="/admin/verifications"))
        db.add(AuditLog(actor_user_id=admin_user.id, actor_role="admin", action="system.seeded", entity_type="database", details={"note": "Demonstration seed initialized"}))

        db.commit()
        print("GIG CONNECT demonstration seed data created successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
