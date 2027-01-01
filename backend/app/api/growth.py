"""Skill assessments (/api/assessments) and micro-learning (/api/learning) routers."""
from datetime import datetime, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.analytics_engines import compute_skill_gap_recommendations
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import (
    Assessment,
    AssessmentAttempt,
    AssessmentOption,
    AssessmentQuestion,
    AssessmentResponse,
    LearningResource,
    User,
    WorkerLearningProgress,
)
from app.services.common import log_audit, notify_user

assessments_router = APIRouter(prefix="/api/assessments", tags=["Skill Assessments"])
learning_router = APIRouter(prefix="/api/learning", tags=["Micro-Learning"])


class QuestionOptionInput(BaseModel):
    option_text: str = Field(..., min_length=1, max_length=500)
    is_correct: bool = False


class QuestionCreate(BaseModel):
    question_text: str = Field(..., min_length=5)
    skill_tag: str = Field("fundamentals", max_length=100)
    explanation: str = ""
    points: int = Field(1, ge=1)
    options: List[QuestionOptionInput] = Field(..., min_length=2)


class AttemptSubmit(BaseModel):
    answers: Dict[str, str]  # {question_id: selected_option_id}


class LearningResourceCreate(BaseModel):
    category_id: Optional[str] = None
    title: str = Field(..., min_length=3, max_length=200)
    description: str = ""
    content_type: str = Field("text", pattern="^(text|audio|video)$")
    skill_tag: str = "fundamentals"
    language: str = "en"
    duration_minutes: int = Field(10, ge=1, le=180)
    content_body: str = ""
    learning_objectives: List[str] = []
    difficulty: str = Field("beginner", pattern="^(beginner|intermediate|advanced)$")


class ProgressUpdate(BaseModel):
    status: str = Field(..., pattern="^(not_started|in_progress|completed)$")
    progress_percent: int = Field(..., ge=0, le=100)


# -------------------- Assessments --------------------
@assessments_router.get("")
def list_assessments(db: Session = Depends(get_db)):
    items = db.query(Assessment).filter(Assessment.is_active.is_(True)).order_by(Assessment.title.asc()).all()
    return [
        {
            "id": a.id,
            "title": a.title,
            "topic": a.topic,
            "description": a.description,
            "duration_minutes": a.duration_minutes,
            "passing_score": a.passing_score,
            "question_count": len(a.questions),
        }
        for a in items
    ]


@assessments_router.get("/{assessment_id}")
def get_assessment(
    assessment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    include_correct = current_user.role == "admin"
    return {
        "id": a.id,
        "title": a.title,
        "topic": a.topic,
        "description": a.description,
        "duration_minutes": a.duration_minutes,
        "passing_score": a.passing_score,
        "questions": [
            {
                "id": q.id,
                "question_text": q.question_text,
                "skill_tag": q.skill_tag,
                "explanation": q.explanation if include_correct else "",
                "points": q.points,
                "options": [
                    {
                        "id": opt.id,
                        "option_text": opt.option_text,
                        **({"is_correct": opt.is_correct} if include_correct else {}),
                    }
                    for opt in q.options
                ],
            }
            for q in sorted(a.questions, key=lambda x: x.order_index)
        ],
    }


@assessments_router.post("/{assessment_id}/questions", status_code=status.HTTP_201_CREATED)
def add_question(
    assessment_id: str,
    payload: QuestionCreate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    if not any(o.is_correct for o in payload.options):
        raise HTTPException(status_code=400, detail="At least one option must be marked correct.")

    q = AssessmentQuestion(
        assessment_id=a.id,
        question_text=payload.question_text,
        skill_tag=payload.skill_tag,
        explanation=payload.explanation,
        points=payload.points,
        order_index=len(a.questions),
    )
    db.add(q)
    db.flush()
    for o in payload.options:
        db.add(AssessmentOption(question_id=q.id, option_text=o.option_text, is_correct=o.is_correct))
    log_audit(db, "assessment.question_added", "assessment", a.id, admin.id, admin.role)
    db.commit()
    return {"id": q.id, "question_text": q.question_text}


@assessments_router.delete("/questions/{question_id}")
def delete_question(
    question_id: str,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    q = db.query(AssessmentQuestion).filter(AssessmentQuestion.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    db.delete(q)
    log_audit(db, "assessment.question_deleted", "assessment_question", question_id, admin.id, admin.role)
    db.commit()
    return {"message": "Question deleted."}


@assessments_router.post("/{assessment_id}/submit", status_code=status.HTTP_201_CREATED)
def submit_attempt(
    assessment_id: str,
    payload: AttemptSubmit,
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    worker = current_user.worker_profile
    a = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Assessment not found.")
    if not a.questions:
        raise HTTPException(status_code=400, detail="Assessment has no questions yet.")

    correct = 0
    gaps = set()
    attempt = AssessmentAttempt(
        assessment_id=a.id,
        worker_id=worker.id,
        total_questions=len(a.questions),
    )
    db.add(attempt)
    db.flush()

    details = []
    for q in a.questions:
        selected_id = payload.answers.get(q.id)
        correct_opt = next((o for o in q.options if o.is_correct), None)
        is_right = bool(correct_opt and selected_id == correct_opt.id)
        if is_right:
            correct += 1
        else:
            gaps.add(q.skill_tag)
        db.add(
            AssessmentResponse(
                attempt_id=attempt.id,
                question_id=q.id,
                selected_option_id=selected_id,
                is_correct=is_right,
            )
        )
        details.append(
            {
                "question_id": q.id,
                "is_correct": is_right,
                "skill_tag": q.skill_tag,
                "explanation": q.explanation,
            }
        )

    score = round((correct / len(a.questions)) * 100, 1)
    if score >= 85:
        level = "advanced"
    elif score >= 60:
        level = "intermediate"
    else:
        level = "beginner"

    attempt.correct_count = correct
    attempt.score_percent = score
    attempt.proficiency_level = level
    attempt.skill_gaps = sorted(gaps)
    attempt.passed = score >= a.passing_score

    notify_user(
        db,
        current_user.id,
        "Assessment Completed",
        f"You scored {score}% ({level.title()}) on '{a.title}'.",
        "assessment",
        "/worker/learning",
    )
    if gaps:
        notify_user(
            db,
            current_user.id,
            "New Learning Recommendations",
            f"Recommended micro-learning modules are ready for: {', '.join(sorted(gaps))}.",
            "learning",
            "/worker/learning",
        )
    db.commit()
    return {
        "attempt_id": attempt.id,
        "assessment_title": a.title,
        "score_percent": score,
        "correct_count": correct,
        "total_questions": len(a.questions),
        "proficiency_level": level,
        "passed": attempt.passed,
        "skill_gaps": sorted(gaps),
        "details": details,
    }


@assessments_router.get("/history/mine")
def my_assessment_history(
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    worker = current_user.worker_profile
    attempts = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.worker_id == worker.id)
        .order_by(AssessmentAttempt.completed_at.desc())
        .all()
    )
    assessments_map = {a.id: a.title for a in db.query(Assessment).all()}
    return [
        {
            "id": att.id,
            "assessment_id": att.assessment_id,
            "assessment_title": assessments_map.get(att.assessment_id, "Assessment"),
            "score_percent": att.score_percent,
            "correct_count": att.correct_count,
            "total_questions": att.total_questions,
            "proficiency_level": att.proficiency_level,
            "passed": att.passed,
            "skill_gaps": att.skill_gaps,
            "completed_at": att.completed_at.isoformat() if att.completed_at else None,
        }
        for att in attempts
    ]


# -------------------- Micro-Learning --------------------
@learning_router.get("/resources")
def list_learning_resources(
    language: Optional[str] = Query(None),
    skill_tag: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(LearningResource).filter(LearningResource.is_active.is_(True))
    if language:
        q = q.filter(LearningResource.language == language)
    if skill_tag:
        q = q.filter(LearningResource.skill_tag.ilike(f"%{skill_tag.strip()}%"))
    items = q.order_by(LearningResource.created_at.desc()).all()
    return [
        {
            "id": r.id,
            "title": r.title,
            "description": r.description,
            "content_type": r.content_type,
            "skill_tag": r.skill_tag,
            "language": r.language,
            "duration_minutes": r.duration_minutes,
            "content_body": r.content_body,
            "learning_objectives": r.learning_objectives,
            "difficulty": r.difficulty,
        }
        for r in items
    ]


@learning_router.post("/resources", status_code=status.HTTP_201_CREATED)
def create_learning_resource(
    payload: LearningResourceCreate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    res = LearningResource(**payload.model_dump())
    db.add(res)
    db.flush()
    log_audit(db, "learning.created", "learning_resource", res.id, admin.id, admin.role, {"title": res.title})
    db.commit()
    db.refresh(res)
    return {"id": res.id, "title": res.title}


@learning_router.delete("/resources/{resource_id}")
def delete_learning_resource(
    resource_id: str,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    res = db.query(LearningResource).filter(LearningResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Learning resource not found.")
    res.is_active = False
    log_audit(db, "learning.deactivated", "learning_resource", resource_id, admin.id, admin.role)
    db.commit()
    return {"message": "Learning resource removed."}


@learning_router.get("/recommendations")
def my_learning_recommendations(
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    return compute_skill_gap_recommendations(db, current_user.worker_profile.id)


@learning_router.get("/progress/mine")
def my_learning_progress(
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    worker = current_user.worker_profile
    rows = db.query(WorkerLearningProgress).filter(WorkerLearningProgress.worker_id == worker.id).all()
    return {
        row.resource_id: {
            "status": row.status,
            "progress_percent": row.progress_percent,
            "completed_at": row.completed_at.isoformat() if row.completed_at else None,
        }
        for row in rows
    }


@learning_router.post("/resources/{resource_id}/progress")
def update_learning_progress(
    resource_id: str,
    payload: ProgressUpdate,
    current_user: User = Depends(require_roles("worker")),
    db: Session = Depends(get_db),
):
    worker = current_user.worker_profile
    res = db.query(LearningResource).filter(LearningResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Learning resource not found.")

    prog = (
        db.query(WorkerLearningProgress)
        .filter(WorkerLearningProgress.worker_id == worker.id, WorkerLearningProgress.resource_id == resource_id)
        .first()
    )
    if not prog:
        prog = WorkerLearningProgress(worker_id=worker.id, resource_id=resource_id)
        db.add(prog)
    prog.status = payload.status
    prog.progress_percent = 100 if payload.status == "completed" else payload.progress_percent
    if payload.status == "completed":
        prog.completed_at = datetime.now(timezone.utc)
    db.commit()
    return {"resource_id": resource_id, "status": prog.status, "progress_percent": prog.progress_percent}
