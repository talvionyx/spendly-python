# Spendly development guide

## Install

Install Node.js 20.9+, Python 3.11+, Git, Docker Desktop, and VS Code.

## Start local PostgreSQL

From repository root:

```bash
docker compose -f infra/docker-compose.yml up -d
```

## Start FastAPI

```bash
cd backend
python -m venv .venv
# Activate .venv, then install dependencies
pip install -r requirements.txt
# Copy .env.example to .env and configure DATABASE_URL
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Windows PowerShell activation: `.venv\Scripts\Activate.ps1`. macOS/Linux: `source .venv/bin/activate`.

## Start Next.js

In a second terminal:

```bash
cd frontend
# Copy .env.example to .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:8000`. Browse to `http://localhost:3000`.

## Test

```bash
cd backend
pytest
```

FastAPI docs: `http://localhost:8000/docs`.

## Deploy

Create Neon PostgreSQL, deploy the `backend` root directory to Render using the repository `render.yaml`, then deploy the `frontend` root directory to Vercel. Set `DATABASE_URL` and `FRONTEND_URL` on Render; set `NEXT_PUBLIC_API_URL` on Vercel. Use the exact public Vercel origin for CORS.
