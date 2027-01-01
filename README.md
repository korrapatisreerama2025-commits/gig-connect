# GIG CONNECT

**Connecting Skills. Creating Opportunities. Strengthening Communities.**

A full-stack cooperative gig economy platform connecting households with verified local service workers across **Hyderabad** (*Madhapur, Gachibowli, Kukatpally, Secunderabad, LB Nagar, Banjara Hills*) — built with **FastAPI**, **SQLAlchemy 2.0**, **PostgreSQL (with zero-config SQLite fallback)**, **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Leaflet/OpenStreetMap**.

---

## Key Features

- **Handcrafted Editorial UI:** warm cream paper (`#FAF8F4`), deep forest green (`#14532D`), warm ochre (`#D97706`), **Fraunces** + **Plus Jakarta Sans** typography, dark/night mode toggle, falling marigold petals, card slideshows, and scroll reveal animations.
- **Full-Screen Split Auth & Access Guards:** Email/Password + **Phone OTP** login (SMS adapter + dev preview), marigold & mango-leaf toran, animated helper mascots, and explicit animated **401 / 403** error screens + **mascot 404 page**.
- **6-Language Accessibility:** live instant switching across **English**, **Telugu (`తెలుగు`)**, **Hindi (`हिन्दी`)**, **Tamil (`தமிழ்`)**, **Kannada (`ಕನ್ನಡ`)**, and **Malayalam (`മലയാളം`)**, plus **Voice Search** and **Text-to-Speech** (`Read aloud` on job offers).
- **GPS Discovery & Booking Lifecycle:** **Detect My Location** Haversine sorting + radius filter on Leaflet map, Emergency **Need Help Now?** quick book, **Interactive Monthly Booking Calendar**, one-click **Book Again**, **Saved Addresses Book**, **Service Rate Guide**, and printable receipts.
- **Explainable Matching & Live Simulator:** weighted scoring with visual breakdown bars, zero decline penalties, and an interactive **Admin Matching Weight Simulator**.
- **Opportunity Equity & Worker Welfare:** Gini fairness audits, CSV exports, and human-reviewed early-warning operational alerts.
- **Worker Skill-to-Income Growth Coach:** MCQ skill assessments, targeted micro-learning reader, readiness score, cooperative badges, **Earnings Trend Chart**, **Printable Member ID Card**, profile/portfolio CRUD, and penalty-free **Leave Dates**.
- **AI Visual Quotes & Production Adapters:** preliminary photo estimates with explicit assumptions/uncertainty, **Razorpay UPI** order/signature verification, **S3-compatible cloud storage** adapter, **MSG91/Twilio** SMS adapter, `/api/health/ready` readiness probe, **floating Cooperative Helper bot**, and **installable mobile PWA** (`manifest.webmanifest` + `sw.js`).

---

## Demo Accounts (Seeded Sample Data)

> All seeded accounts, bookings, stories, and figures are clearly labelled **demonstration data** for evaluation.

| Role | Email | Password |
|------|-------|----------|
| **Cooperative Admin** | `admin@gigconnect.coop` | `Admin@123` |
| **Customer** | `customer@gigconnect.coop` | `Customer@123` |
| **Worker** | `worker@gigconnect.coop` | `Worker@123` |

*Seeded Phone OTP test number:* `+91-9701000201` (Ravi Kumar — Worker).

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

- Health: `http://127.0.0.1:8000/api/health`
- Readiness Probe: `http://127.0.0.1:8000/api/health/ready`
- Swagger / OpenAPI Docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev -- --port 5173 --strictPort
```

- Web App: `http://localhost:5173`

### 3. Deploy with Docker Compose or Render

- **Docker:** `docker compose up --build` (uses [docker-compose.yml](docker-compose.yml) with PostgreSQL 16).
- **Render Blueprint:** connect the repo in Render to auto-provision DB, API, and static frontend from [render.yaml](render.yaml).

---

## Automated Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

```powershell
cd frontend
npm run build
```

See [`.env.example`](.env.example) for all optional production keys and [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for deployment notes.
