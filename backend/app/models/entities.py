"""SQLAlchemy 2.0 ORM models covering all 30+ normalized GIG CONNECT tables."""
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Table,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


# Association table for customer saved favorite workers
favorite_workers = Table(
    "favorite_workers",
    Base.metadata,
    Column("customer_id", String(36), ForeignKey("customer_profiles.id", ondelete="CASCADE"), primary_key=True),
    Column("worker_id", String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), primary_key=True),
    Column("created_at", DateTime(timezone=True), default=_utcnow),
)


# ---------------------------------------------------------------------------
# 1. users
# ---------------------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(30), index=True, nullable=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # customer | worker | admin
    preferred_language: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    customer_profile: Mapped["CustomerProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    worker_profile: Mapped["WorkerProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    admin_profile: Mapped["AdministratorProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    notifications: Mapped[list["Notification"]] = relationship(back_populates="user", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# 2. customer_profiles
# ---------------------------------------------------------------------------
class CustomerProfile(Base):
    __tablename__ = "customer_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    locality: Mapped[str] = mapped_column(String(120), index=True, default="", nullable=False)
    village_or_town: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    district: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    address: Mapped[str] = mapped_column(Text, default="", nullable=False)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    user: Mapped["User"] = relationship(back_populates="customer_profile")
    service_requests: Mapped[list["ServiceRequest"]] = relationship(back_populates="customer")
    bookings: Mapped[list["Booking"]] = relationship(back_populates="customer")
    favorites: Mapped[list["WorkerProfile"]] = relationship(secondary=favorite_workers, backref="favorited_by")


# ---------------------------------------------------------------------------
# 3. worker_profiles
# ---------------------------------------------------------------------------
class WorkerProfile(Base):
    __tablename__ = "worker_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    headline: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    bio: Mapped[str] = mapped_column(Text, default="", nullable=False)
    locality: Mapped[str] = mapped_column(String(120), index=True, default="", nullable=False)
    district: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    service_areas: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    experience_years: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    hourly_rate: Mapped[float] = mapped_column(Float, default=250.0, nullable=False)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)
    verification_status: Mapped[str] = mapped_column(String(20), default="pending", index=True, nullable=False)  # pending | verified | rejected
    verification_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    rating_avg: Mapped[float] = mapped_column(Float, default=0.0, index=True, nullable=False)
    rating_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed_jobs: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    certificates: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    portfolio_items: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    profile_completion: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    user: Mapped["User"] = relationship(back_populates="worker_profile")
    skills: Mapped[list["WorkerSkill"]] = relationship(back_populates="worker", cascade="all, delete-orphan")
    availability_slots: Mapped[list["WorkerAvailability"]] = relationship(back_populates="worker", cascade="all, delete-orphan")
    bookings: Mapped[list["Booking"]] = relationship(back_populates="worker")
    job_offers: Mapped[list["JobOffer"]] = relationship(back_populates="worker")


# ---------------------------------------------------------------------------
# 4. administrator_profiles
# ---------------------------------------------------------------------------
class AdministratorProfile(Base):
    __tablename__ = "administrator_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    department: Mapped[str] = mapped_column(String(120), default="Cooperative Operations", nullable=False)
    designation: Mapped[str] = mapped_column(String(120), default="Cooperative Administrator", nullable=False)
    region: Mapped[str] = mapped_column(String(120), default="Central District", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    user: Mapped["User"] = relationship(back_populates="admin_profile")


# ---------------------------------------------------------------------------
# 5. service_categories
# ---------------------------------------------------------------------------
class ServiceCategory(Base):
    __tablename__ = "service_categories"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    icon: Mapped[str] = mapped_column(String(60), default="wrench", nullable=False)
    base_rate: Mapped[float] = mapped_column(Float, default=300.0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


# ---------------------------------------------------------------------------
# 6. worker_skills
# ---------------------------------------------------------------------------
class WorkerSkill(Base):
    __tablename__ = "worker_skills"
    __table_args__ = (UniqueConstraint("worker_id", "category_id", "skill_name", name="uq_worker_skill"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    category_id: Mapped[str] = mapped_column(String(36), ForeignKey("service_categories.id", ondelete="CASCADE"), index=True, nullable=False)
    skill_name: Mapped[str] = mapped_column(String(100), nullable=False)
    proficiency_level: Mapped[str] = mapped_column(String(30), default="intermediate", nullable=False)  # beginner | intermediate | advanced | certified
    years_experience: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    worker: Mapped["WorkerProfile"] = relationship(back_populates="skills")
    category: Mapped["ServiceCategory"] = relationship()


# ---------------------------------------------------------------------------
# 7. worker_availability
# ---------------------------------------------------------------------------
class WorkerAvailability(Base):
    __tablename__ = "worker_availability"
    __table_args__ = (UniqueConstraint("worker_id", "day_of_week", "start_time", "end_time", name="uq_worker_slot"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    day_of_week: Mapped[int] = mapped_column(Integer, nullable=False)  # 0=Mon .. 6=Sun
    start_time: Mapped[str] = mapped_column(String(10), nullable=False)  # "09:00"
    end_time: Mapped[str] = mapped_column(String(10), nullable=False)    # "18:00"
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    worker: Mapped["WorkerProfile"] = relationship(back_populates="availability_slots")


# ---------------------------------------------------------------------------
# 8. service_requests
# ---------------------------------------------------------------------------
class ServiceRequest(Base):
    __tablename__ = "service_requests"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customer_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    category_id: Mapped[str] = mapped_column(String(36), ForeignKey("service_categories.id", ondelete="RESTRICT"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    locality: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    address: Mapped[str] = mapped_column(Text, default="", nullable=False)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    preferred_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    preferred_time: Mapped[str] = mapped_column(String(20), nullable=False)
    image_urls: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    urgency: Mapped[str] = mapped_column(String(20), default="normal", nullable=False)  # low | normal | urgent
    status: Mapped[str] = mapped_column(String(30), default="open", index=True, nullable=False)  # open | booked | cancelled
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    customer: Mapped["CustomerProfile"] = relationship(back_populates="service_requests")
    category: Mapped["ServiceCategory"] = relationship()
    quotations: Mapped[list["Quotation"]] = relationship(back_populates="service_request", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# 9. bookings
# ---------------------------------------------------------------------------
class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        Index("ix_bookings_worker_schedule", "worker_id", "scheduled_date", "scheduled_time"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    reference_code: Mapped[str] = mapped_column(String(30), unique=True, index=True, nullable=False)
    service_request_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("service_requests.id", ondelete="SET NULL"), nullable=True)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customer_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    worker_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="SET NULL"), index=True, nullable=True)
    category_id: Mapped[str] = mapped_column(String(36), ForeignKey("service_categories.id", ondelete="RESTRICT"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    locality: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    address: Mapped[str] = mapped_column(Text, default="", nullable=False)
    scheduled_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    scheduled_time: Mapped[str] = mapped_column(String(20), nullable=False)
    estimated_hours: Mapped[float] = mapped_column(Float, default=2.0, nullable=False)
    agreed_amount: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="REQUESTED", index=True, nullable=False)
    # REQUESTED | MATCHING | OFFERED | ACCEPTED | IN_PROGRESS | COMPLETION_REVIEW | COMPLETED | CANCELLED | DISPUTED
    matching_explanation: Mapped[str] = mapped_column(Text, default="", nullable=False)
    cancellation_reason: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    customer: Mapped["CustomerProfile"] = relationship(back_populates="bookings")
    worker: Mapped["WorkerProfile | None"] = relationship(back_populates="bookings")
    category: Mapped["ServiceCategory"] = relationship()
    status_history: Mapped[list["BookingStatusHistory"]] = relationship(back_populates="booking", cascade="all, delete-orphan")
    offers: Mapped[list["JobOffer"]] = relationship(back_populates="booking", cascade="all, delete-orphan")
    messages: Mapped[list["Message"]] = relationship(back_populates="booking", cascade="all, delete-orphan")
    proofs: Mapped[list["ProofOfWork"]] = relationship(back_populates="booking", cascade="all, delete-orphan")
    review: Mapped["Review | None"] = relationship(back_populates="booking", uselist=False, cascade="all, delete-orphan")
    disputes: Mapped[list["Dispute"]] = relationship(back_populates="booking", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# 10. job_offers
# ---------------------------------------------------------------------------
class JobOffer(Base):
    __tablename__ = "job_offers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    booking_id: Mapped[str] = mapped_column(String(36), ForeignKey("bookings.id", ondelete="CASCADE"), index=True, nullable=False)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    match_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    match_explanation: Mapped[str] = mapped_column(Text, default="", nullable=False)
    offered_amount: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True, nullable=False)  # pending | accepted | declined | expired
    decline_reason: Mapped[str] = mapped_column(Text, default="", nullable=False)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    booking: Mapped["Booking"] = relationship(back_populates="offers")
    worker: Mapped["WorkerProfile"] = relationship(back_populates="job_offers")


# ---------------------------------------------------------------------------
# 11. booking_status_history
# ---------------------------------------------------------------------------
class BookingStatusHistory(Base):
    __tablename__ = "booking_status_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    booking_id: Mapped[str] = mapped_column(String(36), ForeignKey("bookings.id", ondelete="CASCADE"), index=True, nullable=False)
    from_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    to_status: Mapped[str] = mapped_column(String(30), nullable=False)
    changed_by_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    booking: Mapped["Booking"] = relationship(back_populates="status_history")


# ---------------------------------------------------------------------------
# 12. reviews
# ---------------------------------------------------------------------------
class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    booking_id: Mapped[str] = mapped_column(String(36), ForeignKey("bookings.id", ondelete="CASCADE"), unique=True, nullable=False)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customer_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)  # 1..5
    comment: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    booking: Mapped["Booking"] = relationship(back_populates="review")


# ---------------------------------------------------------------------------
# 13. notifications
# ---------------------------------------------------------------------------
class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    notification_type: Mapped[str] = mapped_column(String(50), default="info", nullable=False)
    link: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    user: Mapped["User"] = relationship(back_populates="notifications")


# ---------------------------------------------------------------------------
# 14. messages
# ---------------------------------------------------------------------------
class Message(Base):
    __tablename__ = "messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    booking_id: Mapped[str] = mapped_column(String(36), ForeignKey("bookings.id", ondelete="CASCADE"), index=True, nullable=False)
    sender_user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    booking: Mapped["Booking"] = relationship(back_populates="messages")


# ---------------------------------------------------------------------------
# 15. assessments
# ---------------------------------------------------------------------------
class Assessment(Base):
    __tablename__ = "assessments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    category_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("service_categories.id", ondelete="SET NULL"), index=True, nullable=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    topic: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=15, nullable=False)
    passing_score: Mapped[int] = mapped_column(Integer, default=60, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    questions: Mapped[list["AssessmentQuestion"]] = relationship(back_populates="assessment", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# 16. assessment_questions
# ---------------------------------------------------------------------------
class AssessmentQuestion(Base):
    __tablename__ = "assessment_questions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    assessment_id: Mapped[str] = mapped_column(String(36), ForeignKey("assessments.id", ondelete="CASCADE"), index=True, nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    skill_tag: Mapped[str] = mapped_column(String(100), default="fundamentals", nullable=False)
    explanation: Mapped[str] = mapped_column(Text, default="", nullable=False)
    points: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    assessment: Mapped["Assessment"] = relationship(back_populates="questions")
    options: Mapped[list["AssessmentOption"]] = relationship(back_populates="question", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# 17. assessment_options
# ---------------------------------------------------------------------------
class AssessmentOption(Base):
    __tablename__ = "assessment_options"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    question_id: Mapped[str] = mapped_column(String(36), ForeignKey("assessment_questions.id", ondelete="CASCADE"), index=True, nullable=False)
    option_text: Mapped[str] = mapped_column(String(500), nullable=False)
    is_correct: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    question: Mapped["AssessmentQuestion"] = relationship(back_populates="options")


# ---------------------------------------------------------------------------
# 18. assessment_attempts
# ---------------------------------------------------------------------------
class AssessmentAttempt(Base):
    __tablename__ = "assessment_attempts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    assessment_id: Mapped[str] = mapped_column(String(36), ForeignKey("assessments.id", ondelete="CASCADE"), index=True, nullable=False)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    score_percent: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    correct_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    proficiency_level: Mapped[str] = mapped_column(String(30), default="beginner", nullable=False)
    skill_gaps: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    responses: Mapped[list["AssessmentResponse"]] = relationship(back_populates="attempt", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# 19. assessment_responses
# ---------------------------------------------------------------------------
class AssessmentResponse(Base):
    __tablename__ = "assessment_responses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    attempt_id: Mapped[str] = mapped_column(String(36), ForeignKey("assessment_attempts.id", ondelete="CASCADE"), index=True, nullable=False)
    question_id: Mapped[str] = mapped_column(String(36), ForeignKey("assessment_questions.id", ondelete="CASCADE"), nullable=False)
    selected_option_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("assessment_options.id", ondelete="SET NULL"), nullable=True)
    is_correct: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    attempt: Mapped["AssessmentAttempt"] = relationship(back_populates="responses")


# ---------------------------------------------------------------------------
# 20. learning_resources
# ---------------------------------------------------------------------------
class LearningResource(Base):
    __tablename__ = "learning_resources"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    category_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("service_categories.id", ondelete="SET NULL"), index=True, nullable=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    content_type: Mapped[str] = mapped_column(String(30), default="text", nullable=False)  # text | audio | video
    skill_tag: Mapped[str] = mapped_column(String(100), index=True, default="fundamentals", nullable=False)
    language: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    content_body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    learning_objectives: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(20), default="beginner", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


# ---------------------------------------------------------------------------
# 21. worker_learning_progress
# ---------------------------------------------------------------------------
class WorkerLearningProgress(Base):
    __tablename__ = "worker_learning_progress"
    __table_args__ = (UniqueConstraint("worker_id", "resource_id", name="uq_worker_learning"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    resource_id: Mapped[str] = mapped_column(String(36), ForeignKey("learning_resources.id", ondelete="CASCADE"), index=True, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="in_progress", nullable=False)  # not_started | in_progress | completed
    progress_percent: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


# ---------------------------------------------------------------------------
# 22. proof_of_work
# ---------------------------------------------------------------------------
class ProofOfWork(Base):
    __tablename__ = "proof_of_work"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    booking_id: Mapped[str] = mapped_column(String(36), ForeignKey("bookings.id", ondelete="CASCADE"), index=True, nullable=False)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False)
    before_image_urls: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    after_image_urls: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    completion_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    ai_check_flags: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    review_status: Mapped[str] = mapped_column(String(30), default="pending_review", nullable=False)  # pending_review | approved | clarification_requested
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    booking: Mapped["Booking"] = relationship(back_populates="proofs")


# ---------------------------------------------------------------------------
# 23. disputes
# ---------------------------------------------------------------------------
class Dispute(Base):
    __tablename__ = "disputes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    booking_id: Mapped[str] = mapped_column(String(36), ForeignKey("bookings.id", ondelete="CASCADE"), index=True, nullable=False)
    raised_by_user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    reason: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    evidence_urls: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="open", index=True, nullable=False)  # open | investigating | awaiting_info | resolved | closed
    resolution_summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    assigned_admin_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    booking: Mapped["Booking"] = relationship(back_populates="disputes")
    actions: Mapped[list["DisputeAction"]] = relationship(back_populates="dispute", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# 24. dispute_actions
# ---------------------------------------------------------------------------
class DisputeAction(Base):
    __tablename__ = "dispute_actions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    dispute_id: Mapped[str] = mapped_column(String(36), ForeignKey("disputes.id", ondelete="CASCADE"), index=True, nullable=False)
    actor_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action_type: Mapped[str] = mapped_column(String(50), nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    dispute: Mapped["Dispute"] = relationship(back_populates="actions")


# ---------------------------------------------------------------------------
# 25. quotations
# ---------------------------------------------------------------------------
class Quotation(Base):
    __tablename__ = "quotations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    service_request_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("service_requests.id", ondelete="SET NULL"), index=True, nullable=True)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customer_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    worker_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="SET NULL"), nullable=True)
    category_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("service_categories.id", ondelete="SET NULL"), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    estimated_labor: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    estimated_materials: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    additional_charges: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    total_estimated: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    assumptions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    missing_info_questions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    uncertainty_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    is_ai_preliminary: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="draft_pending_review", index=True, nullable=False)  # draft_pending_review | approved | shared | rejected
    valid_until: Mapped[date | None] = mapped_column(Date, nullable=True)
    approved_by_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    service_request: Mapped["ServiceRequest | None"] = relationship(back_populates="quotations")
    items: Mapped[list["QuotationItem"]] = relationship(back_populates="quotation", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# 26. quotation_items
# ---------------------------------------------------------------------------
class QuotationItem(Base):
    __tablename__ = "quotation_items"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    quotation_id: Mapped[str] = mapped_column(String(36), ForeignKey("quotations.id", ondelete="CASCADE"), index=True, nullable=False)
    item_type: Mapped[str] = mapped_column(String(30), default="labor", nullable=False)  # labor | material | fee
    label: Mapped[str] = mapped_column(String(200), nullable=False)
    quantity: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    unit_price: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    line_total: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    quotation: Mapped["Quotation"] = relationship(back_populates="items")


# ---------------------------------------------------------------------------
# 27. opportunity_analytics
# ---------------------------------------------------------------------------
class OpportunityAnalytics(Base):
    __tablename__ = "opportunity_analytics"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    period_label: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # e.g. "2026-11"
    jobs_offered: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    jobs_accepted: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    jobs_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_earnings: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_job_value: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    equity_index: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    context_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


# ---------------------------------------------------------------------------
# 28. welfare_alerts
# ---------------------------------------------------------------------------
class WelfareAlert(Base):
    __tablename__ = "welfare_alerts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    worker_id: Mapped[str] = mapped_column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    alert_type: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    severity: Mapped[str] = mapped_column(String(20), default="medium", index=True, nullable=False)  # low | medium | high
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    indicator_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    recommended_action: Mapped[str] = mapped_column(Text, default="", nullable=False)
    review_status: Mapped[str] = mapped_column(String(30), default="open", index=True, nullable=False)  # open | under_review | resolved | dismissed
    admin_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    reviewed_by_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


# ---------------------------------------------------------------------------
# 29. locality_demand
# ---------------------------------------------------------------------------
class LocalityDemand(Base):
    __tablename__ = "locality_demand"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    locality: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    category_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("service_categories.id", ondelete="SET NULL"), index=True, nullable=True)
    period_label: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # "2026-11"
    request_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    fulfilled_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    unfulfilled_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    available_workers: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    forecast_next_period: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    confidence_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


# ---------------------------------------------------------------------------
# 30. audit_logs
# ---------------------------------------------------------------------------
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    actor_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True)
    actor_role: Mapped[str] = mapped_column(String(20), default="system", nullable=False)
    action: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    entity_type: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    entity_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    details: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)
