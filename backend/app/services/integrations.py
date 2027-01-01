"""Configurable production adapters for Storage, SMS/OTP, Payments, Vision AI, Translation, and Speech.

Every adapter honestly reports whether live credentials are configured so the app never
pretends an unconfigured external service is active.
"""
import logging
import httpx

from app.core.config import settings

logger = logging.getLogger("gig_connect.integrations")


def get_integrations_status() -> dict:
    """Honestly report configuration state of optional external production integrations."""
    sms_provider = settings.SMS_PROVIDER.lower()
    sms_configured = (
        (sms_provider == "msg91" and bool(settings.SMS_API_KEY))
        or (sms_provider == "twilio" and bool(settings.TWILIO_ACCOUNT_SID and settings.SMS_API_KEY and settings.TWILIO_FROM_NUMBER))
    )
    storage_configured = settings.STORAGE_PROVIDER.lower() == "s3" and bool(
        settings.S3_BUCKET and settings.S3_ACCESS_KEY_ID and settings.S3_SECRET_ACCESS_KEY
    )
    razorpay_configured = bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET)
    gemini_configured = bool(settings.GEMINI_API_KEY)
    translation_configured = settings.TRANSLATION_PROVIDER.lower() != "local" and bool(settings.TRANSLATION_API_KEY)
    speech_configured = settings.SPEECH_PROVIDER.lower() != "browser" and bool(settings.SPEECH_API_KEY)

    return {
        "storage": {
            "provider": settings.STORAGE_PROVIDER,
            "configured": storage_configured,
            "mode": "s3_cloud" if storage_configured else "local_disk_dev (configure S3_BUCKET for production)",
        },
        "sms": {
            "provider": settings.SMS_PROVIDER,
            "configured": sms_configured,
            "mode": "live" if sms_configured else "disabled (in-app notifications active)",
        },
        "payments": {
            "provider": "razorpay",
            "configured": razorpay_configured,
            "mode": "live_razorpay" if razorpay_configured else "sandbox_unconfigured (set RAZORPAY_KEY_ID/SECRET)",
        },
        "vision_ai": {
            "provider": "gemini" if gemini_configured else "local_pillow_heuristic",
            "configured": gemini_configured,
            "mode": f"live_{settings.GEMINI_MODEL}" if gemini_configured else "local_fallback (set GEMINI_API_KEY)",
        },
        "translation": {
            "provider": settings.TRANSLATION_PROVIDER,
            "configured": translation_configured,
            "mode": "live_api" if translation_configured else "local_dictionary (EN, TE, HI)",
        },
        "speech_recognition": {
            "provider": settings.SPEECH_PROVIDER,
            "configured": speech_configured,
            "mode": "live_api" if speech_configured else "browser_web_speech_fallback",
        },
    }


def send_sms_if_configured(phone: str | None, message: str) -> dict:
    """Dispatch SMS via MSG91 or Twilio when live credentials are configured."""
    if not phone:
        return {"sent": False, "reason": "No phone number provided."}

    provider = settings.SMS_PROVIDER.lower()
    if provider == "msg91" and settings.SMS_API_KEY:
        try:
            resp = httpx.post(
                "https://control.msg91.com/api/v5/flow/",
                headers={"authkey": settings.SMS_API_KEY, "Content-Type": "application/json"},
                json={"sender": settings.SMS_SENDER_ID, "mobiles": phone, "message": message},
                timeout=8.0,
            )
            return {"sent": resp.is_success, "provider": "msg91", "status_code": resp.status_code}
        except Exception as exc:
            logger.warning("MSG91 SMS send failed: %s", exc)
            return {"sent": False, "provider": "msg91", "reason": str(exc)}

    if provider == "twilio" and settings.TWILIO_ACCOUNT_SID and settings.SMS_API_KEY and settings.TWILIO_FROM_NUMBER:
        try:
            url = f"https://api.twilio.com/2010-04-01/Accounts/{settings.TWILIO_ACCOUNT_SID}/Messages.json"
            resp = httpx.post(
                url,
                auth=(settings.TWILIO_ACCOUNT_SID, settings.SMS_API_KEY),
                data={"From": settings.TWILIO_FROM_NUMBER, "To": phone, "Body": message},
                timeout=8.0,
            )
            return {"sent": resp.is_success, "provider": "twilio", "status_code": resp.status_code}
        except Exception as exc:
            logger.warning("Twilio SMS send failed: %s", exc)
            return {"sent": False, "provider": "twilio", "reason": str(exc)}

    return {
        "sent": False,
        "provider": "none",
        "reason": "SMS provider not configured; delivered via in-app notification.",
    }
