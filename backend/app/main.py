"""GIG CONNECT FastAPI application entrypoint."""
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import auth_router, users_router
from app.api.bookings import (
    bookings_router,
    messages_router,
    notifications_router,
    offers_router,
    reviews_router,
)
from app.api.governance import (
    admin_router,
    analytics_router,
    demand_router,
    welfare_router,
)
from app.api.growth import assessments_router, learning_router
from app.api.marketplace import (
    customers_router,
    matching_router,
    services_router,
    workers_router,
)
from app.api.trust import disputes_router, files_router, proof_router, quotations_router
from app.api.payments import payments_router
from app.core.config import settings
from app.core.database import Base, engine
from app.core.errors import register_exception_handlers
from sqlalchemy import text

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    # Create tables automatically on dev startup if not yet migrated
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="GIG CONNECT API",
    description=(
        "Cooperative gig economy platform API connecting rural and semi-urban customers "
        "with verified local service workers, fair opportunity analytics, skill assessments, "
        "AI-assisted preliminary quotations, and worker welfare monitoring."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

for router in [
    auth_router,
    users_router,
    customers_router,
    workers_router,
    services_router,
    matching_router,
    bookings_router,
    offers_router,
    reviews_router,
    messages_router,
    notifications_router,
    assessments_router,
    learning_router,
    proof_router,
    disputes_router,
    quotations_router,
    analytics_router,
    welfare_router,
    demand_router,
    admin_router,
    payments_router,
    files_router,
]:
    app.include_router(router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "database": "sqlite" if settings.is_sqlite else "postgresql",
    }


@app.get("/api/health/ready", tags=["Health"])
def readiness_check():
    """Production readiness probe checking database connectivity and adapter states."""
    from app.services.integrations import get_integrations_status

    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    return {
        "ready": db_ok,
        "database_connected": db_ok,
        "database_dialect": "sqlite" if settings.is_sqlite else "postgresql",
        "integrations": get_integrations_status(),
    }
