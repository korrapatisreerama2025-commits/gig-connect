# GIG CONNECT

**Connecting Skills. Creating Opportunities. Strengthening Communities.**

A full-stack cooperative gig economy platform connecting rural and semi-urban customers with verified local service workers — built with **FastAPI**, **SQLAlchemy 2.0**, **PostgreSQL (with zero-config SQLite fallback)**, **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Leaflet/OpenStreetMap**.

---

## Key Features

- **Public Website:** Landing page, Services catalog, How It Works, About Us, Contact, Login, Register, Privacy Policy, and Terms & Conditions.
- **Role-Based Dashboards:** Dedicated authenticated portals for **Customers**, **Workers**, and **Cooperative Administrators**.
- **Service Discovery & Booking Lifecycle:** Full state machine (`REQUESTED → MATCHING → OFFERED → ACCEPTED → IN_PROGRESS → COMPLETION_REVIEW → COMPLETED`, plus `CANCELLED` & `DISPUTED`) with server-side double-booking prevention.
- **Explainable Intelligent Worker Matching:** Weighted scoring using skills, locality/distance, availability, experience, rating, and workload fairness — zero sensitive personal attributes and **zero penalties for declining unsuitable jobs**.
- **Worker Opportunity Equity Audit:** Measures offer/completion/earnings distribution, Gini fairness indices, and contextual imbalance notes (never labeling low counts as underperformance).
- **Worker Welfare Early-Warning System:** Explainable operational indicators (opportunity gaps, cancellation exposure, unresolved disputes) requiring human administrator review — never medical diagnoses or automatic actions.
- **Skill Assessments & Micro-Learning:** Timed MCQ assessments with automatic evaluation, proficiency levels, skill-gap diagnostics, and curated multilingual learning modules.
- **Proof of Work & Dispute Resolution:** Before/after photo uploads, customer confirmation, messaging, receipts, and auditable admin dispute mediation.
- **AI-Assisted Visual Estimate & Quotation Generator:** Safe image inspection with draft itemized cost breakdown, explicit assumptions, follow-up questions, uncertainty disclosures, and mandatory human approval.
- **Hyperlocal Demand Forecasting:** Transparent moving-average baseline forecast with Leaflet demand heatmap and suggested worker capacity.
- **Multilingual & Voice Accessibility:** Live switching between **English**, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)** plus browser Web Speech API fallback.
- **Configurable External Integrations:** Honest adapter status for SMS, translation, and speech recognition services.

---

## Demo Accounts (Seeded Sample Data)

> All seeded accounts, bookings, worker stories, and impact figures are clearly labelled **demonstration data** for university evaluation.

| Role | Email | Password |
|------|-------|----------|
| **Cooperative Admin** | `admin@gigconnect.coop` | `Admin@123` |
| **Customer** | `customer@gigconnect.coop` | `Customer@123` |
| **Worker** | `worker@gigconnect.coop` | `Worker@123` |

Additional seeded customers (`suresh.c@gigconnect.coop`, `meena.c@gigconnect.coop`, etc.) and workers (`lakshmi.w@gigconnect.coop`, `mahesh.w@gigconnect.coop`, etc.) share the same role passwords.

---

## Quick Start (Local Development)

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
.\.venv\Scripts\python.exe -m seed.seed_data
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

- API Health: `http://localhost:8000/api/health`
- Interactive Swagger / OpenAPI Docs: `http://localhost:8000/docs`

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

- Web Application: `http://localhost:5173` (proxies `/api` to `http://localhost:8000`)

### 3. Running with Docker Compose (PostgreSQL)

```bash
cp .env.example .env
docker compose up --build
```

---

## Running Automated Tests

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Type Check & Production Build
```powershell
cd frontend
npm run build
```

---

## Environment Variables

See `.env.example` for full configuration, including `DATABASE_URL` (PostgreSQL or SQLite), `SECRET_KEY`, `CORS_ORIGINS`, `MATCH_WEIGHT_*`, and optional `SMS_*`, `TRANSLATION_*`, and `SPEECH_*` adapters.

## Documentation

- Architecture & Database ER Diagram: see `docs/DEPLOYMENT.md` and the generated architecture blueprint.
- Deployment Guide: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
