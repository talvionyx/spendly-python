# SPENDLY

**Spendly** is a lightweight personal finance application for recording income and expenses, organizing transactions by category, reviewing transaction history, and seeing a simple financial summary.

This repository contains a Next.js + TypeScript frontend and a Python + FastAPI backend backed by PostgreSQL. The MVP deliberately focuses on transaction CRUD, reliable decimal money handling, type/category filtering, and a readable dashboard.

## MVP acceptance criteria

- Dashboard income, expenses, and balance are calculated from persisted database records.
- A user can create, view, edit, and delete transactions.
- Transactions can be filtered by type and category.
- The dashboard is responsive on desktop and mobile-sized screens.
- Empty, loading, API-error, and no-filter-results states are handled.
- The backend validates all incoming data and returns consistent JSON errors.
- The application can be deployed with a public frontend URL and a separately hosted API.

## Explicitly out of scope

User registration/login and multi-user accounts; bank integrations, payment processing, and automatic imports; recurring transactions, budgets, notifications, and advanced analytics; multi-currency, tax calculations, and financial advice; native mobile apps.

> **Public demo warning:** Authentication is intentionally excluded from this MVP. A public deployment therefore exposes one shared transaction dataset to anyone who can reach the application. Use synthetic/demo data only; do not enter real personal financial information.

## Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | Next.js 15, React 19, TypeScript | Dashboard, forms, filters, and interactions |
| Styling | Tailwind CSS, shadcn/ui-style local components, Radix UI | Responsive styling and reusable interface primitives |
| Backend | Python 3.11+, FastAPI | REST endpoints, validation, business rules, and error handling |
| Validation | Pydantic v2 | Backend request validation and typed schemas |
| ORM | SQLAlchemy 2 | Typed relational database access |
| Migrations | Alembic | Versioned database schema migrations |
| Database | PostgreSQL | Persistent transactions and exact decimal amounts |
| Local database | Docker Compose | Repeatable local PostgreSQL instance |
| Testing | Pytest, HTTPX, FastAPI TestClient | Backend API and behavior tests |
| API format | REST + JSON | Frontend/backend communication |
| Source control | Git + GitHub | Version history and collaboration |
| Frontend hosting | Vercel | Public Next.js application |
| Backend hosting | Render | Public FastAPI service |
| Database hosting | Neon | Managed PostgreSQL |
| Development tools | VS Code, Node.js, Python, Docker, Postman, Cursor or Claude Code | Development, testing, and coding assistance |

## Repository structure

```text
spendly/
├── frontend/
│   └── src/
│       ├── app/                  # Next.js App Router page and styles
│       ├── components/           # Dashboard and transaction form
│       └── lib/                  # API client, types, and helpers
├── backend/
│   ├── app/
│   │   ├── api/routes/           # FastAPI route handlers
│   │   ├── core/                 # Application configuration
│   │   ├── db/                   # SQLAlchemy base and session
│   │   ├── models/               # SQLAlchemy database models
│   │   ├── repositories/         # Database queries and persistence
│   │   ├── schemas/              # Pydantic request schemas
│   │   ├── services/             # Response serialization and domain helpers
│   │   └── main.py               # FastAPI application and error handlers
│   ├── migrations/               # Alembic migrations
│   ├── tests/                    # API tests
│   ├── requirements.txt
│   └── alembic.ini
├── docs/                         # Architecture, API, and development guides
├── infra/docker-compose.yml      # Local PostgreSQL
└── render.yaml                   # Render backend deployment blueprint
```

## Prerequisites

- Node.js 20.9 or newer and npm
- Python 3.11 or newer (Python 3.12 recommended)
- Git
- Docker Desktop (recommended for local PostgreSQL)
- VS Code or another editor
- Postman or Bruno for manual API testing

## Run locally

### 1. Start PostgreSQL

From the repository root:

```bash
docker compose -f infra/docker-compose.yml up -d
```

This starts PostgreSQL on `localhost:5432`, with a local development database named `spendly`. These credentials are for local development only.

### 2. Configure and run the FastAPI backend

```bash
cd backend
```

Create a virtual environment and install dependencies:

**Windows PowerShell**

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

**macOS / Linux**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
```

The local `.env` should contain:

```env
DATABASE_URL=postgresql+psycopg://spendly:spendly_local_password@localhost:5432/spendly
FRONTEND_URL=http://localhost:3000
APP_ENV=development
```

Apply the database migration and start the API:

```bash
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API base URL: `http://localhost:8000`  
Interactive API documentation: `http://localhost:8000/docs`  
Health check: `http://localhost:8000/api/health`

### 3. Configure and run the Next.js frontend

Open a second terminal from the repository root:

```bash
cd frontend
```

**Windows PowerShell**

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

**macOS / Linux**

```bash
cp .env.example .env.local
npm install
npm run dev
```

The frontend environment file should contain:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Open `http://localhost:3000`.

### 4. Run tests and checks

Backend (from `backend/`, with the virtual environment active):

```bash
pytest
python -m compileall app migrations tests
```

Frontend (from `frontend/`):

```bash
npm run typecheck
npm run lint
npm run build
```

The backend tests use an isolated in-memory SQLite database for fast API tests. The deployed application and normal local run use PostgreSQL.

## Database model

The MVP has one persistent table: `transactions`.

| Field | PostgreSQL type | Rule |
|---|---|---|
| `id` | UUID | Primary key generated by the application |
| `title` | VARCHAR(80) | Required, trimmed, maximum 80 characters |
| `amount` | NUMERIC(14,2) | Required and greater than zero |
| `type` | VARCHAR / constrained enum | `INCOME` or `EXPENSE` |
| `category` | VARCHAR(40) | Required; must match the selected type |
| `date` | DATE | Required transaction date |
| `created_at` | TIMESTAMP WITH TIME ZONE | Set on creation |
| `updated_at` | TIMESTAMP WITH TIME ZONE | Updated on changes |

### Categories

**Income:** Salary, Freelance, Investment, Other income.

**Expense:** Food, Transport, Shopping, Housing, Entertainment, Bills, Other expense.

The API rejects a category that does not belong to the selected transaction type. For example, `Food` cannot be used for an `INCOME` transaction. The database also enforces this rule with a check constraint.

### Money calculation

- Total income = sum of all `INCOME` transaction amounts.
- Total expenses = sum of all `EXPENSE` transaction amounts.
- Current balance = total income − total expenses.

Amounts are stored as PostgreSQL `NUMERIC(14,2)` and returned as decimal strings such as `"45.90"`. The application does not use binary floating-point arithmetic for stored money. The summary is all-time; type/category filters affect the transaction list only.

## REST API

All endpoints are prefixed with `/api` and use JSON.

| Method | Endpoint | Purpose | Success status |
|---|---|---|---|
| GET | `/api/transactions` | List; optional `type` and `category` filters | 200 |
| GET | `/api/transactions/:id` | Get one transaction | 200 |
| POST | `/api/transactions` | Create a transaction | 201 |
| PUT | `/api/transactions/:id` | Update a transaction | 200 |
| DELETE | `/api/transactions/:id` | Delete a transaction | 204 |
| GET | `/api/transactions/summary` | Return income, expenses, and balance | 200 |
| GET | `/api/health` | Health check including database connectivity | 200 |

Example create request:

```json
{
  "title": "Groceries",
  "amount": "45.90",
  "type": "EXPENSE",
  "category": "Food",
  "date": "2026-11-24"
}
```

Example summary response:

```json
{
  "totalIncome": "4500.00",
  "totalExpenses": "1850.00",
  "balance": "2650.00"
}
```

Errors use a consistent envelope, for example:

```json
{
  "error": {
    "message": "Amount must be greater than zero"
  }
}
```

Validation errors use HTTP 400, missing records use 404, successful deletion uses 204, and unexpected server errors use 500. Server stack traces and database credentials are never returned to the client.

## Deployment

### Neon PostgreSQL

1. Create a PostgreSQL project in Neon.
2. Copy its connection string.
3. Set `DATABASE_URL` in the Render service environment. Ensure the URL includes `sslmode=require`. The application supports standard `postgresql://` Neon URLs and converts them to the psycopg 3 SQLAlchemy driver.

### Render FastAPI backend

The root `render.yaml` defines the API service. Connect the repository to Render and deploy the blueprint. Configure:

- `DATABASE_URL`: Neon PostgreSQL connection string.
- `FRONTEND_URL`: exact public Vercel origin, e.g. `https://your-spendly.vercel.app`.
- `APP_ENV`: `production`.

The start command applies Alembic migrations and starts Uvicorn. The health check is `/api/health`.

### Vercel frontend

1. Import the GitHub repository into Vercel.
2. Set the project root directory to `frontend`.
3. Set `NEXT_PUBLIC_API_URL` to the public Render API URL (no trailing slash).
4. Deploy.
5. Update Render's `FRONTEND_URL` to the deployed Vercel URL and redeploy the API if needed.

### Deployment flow

```text
Browser
  |
  v
Vercel: Next.js + TypeScript
  |  HTTPS / REST / JSON
  v
Render: FastAPI + Python
  |  SQLAlchemy / psycopg 3
  v
Neon: PostgreSQL
```

A public URL is not created by this source package itself. You must connect your own GitHub, Vercel, Render, and Neon accounts and configure their environment variables.

## Git workflow

Create an honest repository history from the actual work you perform:

```bash
git init
git branch -M main
git add .
git commit -m "Build Spendly frontend and FastAPI backend"
```

Create an empty GitHub repository and push it:

```bash
git remote add origin https://github.com/YOUR_USERNAME/spendly.git
git push -u origin main
```

Do not backdate or manufacture commits. Make future commits when real, reviewable changes are completed.
