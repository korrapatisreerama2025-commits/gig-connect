"""Authentication (/api/auth) and User profile (/api/users) routers."""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.errors import enforce_auth_rate_limit
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.entities import CustomerProfile, User, WorkerProfile
from app.services.common import log_audit, notify_user

auth_router = APIRouter(prefix="/api/auth", tags=["Authentication"])
users_router = APIRouter(prefix="/api/users", tags=["Users"])


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)
    phone: Optional[str] = Field(None, max_length=30)
    role: str = Field("customer", pattern="^(customer|worker)$")
    locality: str = Field("Madhapur", max_length=120)
    district: str = Field("Hyderabad", max_length=120)
    preferred_language: str = Field("en", pattern="^(en|te|hi|ta|kn|ml)$")


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=30)
    preferred_language: Optional[str] = Field(None, pattern="^(en|te|hi)$")


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6, max_length=100)


def _serialize_user(user: User) -> dict:
    data = {
        "id": user.id,
        "email": user.email,
        "phone": user.phone,
        "full_name": user.full_name,
        "role": user.role,
        "preferred_language": user.preferred_language,
        "is_active": user.is_active,
        "is_verified": user.is_verified,
        "avatar_url": user.avatar_url,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }
    if user.role == "customer" and user.customer_profile:
        data["customer_profile_id"] = user.customer_profile.id
        data["locality"] = user.customer_profile.locality
    elif user.role == "worker" and user.worker_profile:
        data["worker_profile_id"] = user.worker_profile.id
        data["locality"] = user.worker_profile.locality
        data["verification_status"] = user.worker_profile.verification_status
        data["profile_completion"] = user.worker_profile.profile_completion
    return data


@auth_router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    enforce_auth_rate_limit(request)
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user = User(
        email=email,
        phone=payload.phone,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        preferred_language=payload.preferred_language,
        is_active=True,
        is_verified=payload.role == "customer",
    )
    db.add(user)
    db.flush()

    if payload.role == "customer":
        db.add(
            CustomerProfile(
                user_id=user.id,
                locality=payload.locality,
                village_or_town=payload.locality,
                district=payload.district,
            )
        )
        notify_user(
            db,
            user.id,
            "Welcome to GIG CONNECT",
            "Discover verified local cooperative service workers in your locality.",
            "welcome",
            "/customer/services",
        )
    else:
        db.add(
            WorkerProfile(
                user_id=user.id,
                headline="Local Skilled Service Provider",
                locality=payload.locality,
                district=payload.district,
                service_areas=[payload.locality],
                verification_status="pending",
                profile_completion=30,
            )
        )
        notify_user(
            db,
            user.id,
            "Welcome to the Cooperative",
            "Complete your skills, availability, and locality profile to start receiving job offers.",
            "welcome",
            "/worker/profile",
        )

    log_audit(db, "user.registered", "user", user.id, user.id, user.role, {"email": email})
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role, user.email)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@auth_router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    enforce_auth_rate_limit(request)
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email address or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact cooperative administration.",
        )

    token = create_access_token(user.id, user.role, user.email)
    log_audit(db, "user.login", "user", user.id, user.id, user.role)
    db.commit()
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@auth_router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@auth_router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_audit(db, "user.logout", "user", current_user.id, current_user.id, current_user.role)
    db.commit()
    return {"message": "Logged out successfully."}


# -------------------- Phone OTP Login (Real SMS Adapter + Dev Fallback) --------------------
import secrets
import time
from app.core.config import settings
from app.services.integrations import send_sms_if_configured

_OTP_STORE: dict[str, tuple[str, float]] = {}


class OtpRequestPayload(BaseModel):
    phone: str = Field(..., min_length=8, max_length=20)


class OtpVerifyPayload(BaseModel):
    phone: str = Field(..., min_length=8, max_length=20)
    otp: str = Field(..., min_length=4, max_length=8)


@auth_router.post("/otp/request")
def request_phone_otp(payload: OtpRequestPayload, request: Request, db: Session = Depends(get_db)):
    enforce_auth_rate_limit(request)
    phone = payload.phone.strip()
    user = db.query(User).filter(User.phone == phone).first()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this phone number.")

    otp = f"{secrets.randbelow(900000) + 100000}"
    _OTP_STORE[phone] = (otp, time.time() + 300)
    sms_res = send_sms_if_configured(phone, f"Your GIG CONNECT login OTP is {otp}. Valid for 5 minutes.")

    return {
        "phone": phone,
        "sms_sent": sms_res.get("sent", False),
        "message": (
            "OTP sent via SMS."
            if sms_res.get("sent")
            else "SMS provider not configured (development mode)."
        ),
        **({"dev_otp_preview": otp} if (settings.APP_ENV == "development" and not sms_res.get("sent")) else {}),
    }


@auth_router.post("/otp/verify")
def verify_phone_otp(payload: OtpVerifyPayload, request: Request, db: Session = Depends(get_db)):
    enforce_auth_rate_limit(request)
    phone = payload.phone.strip()
    entry = _OTP_STORE.get(phone)
    if not entry:
        raise HTTPException(status_code=400, detail="No OTP requested for this phone number.")
    expected, exp = entry
    if time.time() > exp:
        _OTP_STORE.pop(phone, None)
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new one.")
    if not secrets.compare_digest(expected, payload.otp.strip()):
        raise HTTPException(status_code=401, detail="Invalid OTP code.")

    _OTP_STORE.pop(phone, None)
    user = db.query(User).filter(User.phone == phone).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=403, detail="Account unavailable.")

    token = create_access_token(user.id, user.role, user.email)
    log_audit(db, "user.otp_login", "user", user.id, user.id, user.role)
    db.commit()
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


# -------------------- Phone OTP Login (Real SMS Adapter + Dev Fallback) --------------------
import secrets
import time
from app.core.config import settings
from app.services.integrations import send_sms_if_configured

_OTP_STORE: dict[str, tuple[str, float]] = {}  # phone -> (otp, expires_at)


class OtpRequestPayload(BaseModel):
    phone: str = Field(..., min_length=8, max_length=20)


class OtpVerifyPayload(BaseModel):
    phone: str = Field(..., min_length=8, max_length=20)
    otp: str = Field(..., min_length=4, max_length=8)


@auth_router.post("/otp/request")
def request_phone_otp(payload: OtpRequestPayload, request: Request, db: Session = Depends(get_db)):
    enforce_auth_rate_limit(request)
    phone = payload.phone.strip()
    user = db.query(User).filter(User.phone == phone).first()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with this phone number.")

    otp = f"{secrets.randbelow(900000) + 100000}"
    _OTP_STORE[phone] = (otp, time.time() + 300)  # 5 min TTL
    sms_res = send_sms_if_configured(phone, f"Your GIG CONNECT login OTP is {otp}. Valid for 5 minutes.")

    return {
        "phone": phone,
        "sms_sent": sms_res.get("sent", False),
        "message": (
            "OTP sent via SMS."
            if sms_res.get("sent")
            else "SMS provider not configured (development mode)."
        ),
        **({"dev_otp_preview": otp} if (settings.APP_ENV == "development" and not sms_res.get("sent")) else {}),
    }


@auth_router.post("/otp/verify")
def verify_phone_otp(payload: OtpVerifyPayload, request: Request, db: Session = Depends(get_db)):
    enforce_auth_rate_limit(request)
    phone = payload.phone.strip()
    entry = _OTP_STORE.get(phone)
    if not entry:
        raise HTTPException(status_code=400, detail="No OTP requested for this phone number.")
    expected, exp = entry
    if time.time() > exp:
        _OTP_STORE.pop(phone, None)
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new one.")
    if not secrets.compare_digest(expected, payload.otp.strip()):
        raise HTTPException(status_code=401, detail="Invalid OTP code.")

    _OTP_STORE.pop(phone, None)
    user = db.query(User).filter(User.phone == phone).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=403, detail="Account unavailable.")

    token = create_access_token(user.id, user.role, user.email)
    log_audit(db, "user.otp_login", "user", user.id, user.id, user.role)
    db.commit()
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@users_router.put("/me")
def update_me(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone
    if payload.preferred_language is not None:
        current_user.preferred_language = payload.preferred_language
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


@users_router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
    current_user.password_hash = hash_password(payload.new_password)
    log_audit(db, "user.password_changed", "user", current_user.id, current_user.id, current_user.role)
    db.commit()
    return {"message": "Password updated successfully."}
