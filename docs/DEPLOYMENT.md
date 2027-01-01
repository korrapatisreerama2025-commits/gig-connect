# GIG CONNECT — Deployment Guide

## Production Architecture

- **Database:** PostgreSQL 16 (managed instance or Docker service `db`).
- **Backend:** FastAPI served via Uvicorn/Gunicorn with Alembic migrations (`alembic upgrade head`).
- **Frontend:** Static production bundle built with `npm run build` and served by Nginx (reverse-proxying `/api` to the backend container).

## Docker Compose Deployment

1. Copy `.env.example` to `.env` and set a strong random `SECRET_KEY`.
2. Update `CORS_ORIGINS` to include your deployed frontend origin.
3. Run:
   ```bash
   docker compose up -d --build
   ```
4. Verify:
   - `GET /api/health` returns `{"status": "healthy", "database": "postgresql"}`.
   - `GET /docs` serves the OpenAPI specification.

## Switching from SQLite (Local Dev) to PostgreSQL

Set the environment variable:
```env
DATABASE_URL=postgresql+psycopg://gigconnect:<password>@<host>:5432/gigconnect
```
Then run:
```bash
cd backend
alembic upgrade head
python -m seed.seed_data   # optional demo seed
```

## Security Checklist

- Replace `SECRET_KEY` with at least 64 random bytes.
- Never commit `.env` or API keys to version control.
- Restrict `CORS_ORIGINS` to explicit production domains.
- Back up PostgreSQL and the `backend_uploads` volume regularly.
