# Upgrade Spendly V1 to V2 (Windows)

## 1. Back up

Use your existing Python repository, not the Express edition. Export or back up PostgreSQL with Railway's database backup facilities or pg_dump. Copy your project folder somewhere safe, including its private environment files. Stop local frontend and backend. Commit or otherwise safely preserve your existing changes before applying the update. Never add `.env`, `.env.local` or `.venv` to Git.

## 2. Apply the update ZIP

The patch archive contains only changed/new files under `backend`, `frontend` and `docs`, plus README. It does not contain your database credentials, old migration, Git metadata, lockfile, or connection module. If you changed a file included in the ZIP, merge the changes rather than blindly overwriting it. In particular preserve any local package.json changes you need.

Open the existing project root in PowerShell (the directory containing backend and frontend). Adjust the download path if needed:

```powershell
$zip = "$HOME\Downloads\spendly-v2-update.zip"
$patch = Join-Path $env:TEMP ("spendly-v2-" + [guid]::NewGuid())
Expand-Archive -Path $zip -DestinationPath $patch
Get-ChildItem -LiteralPath $patch | Copy-Item -Destination (Get-Location).Path -Recurse -Force
git status
git diff
```

## 3. Backend migration and execution

If your local backend uses the same Railway database as production, this migration will add a table to that database. Back up first. Use the existing `.env`. The local database URL must be the public connection string; deployed Railway uses the internal reference. In your existing backend folder:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic current
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m alembic current
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

If `.venv` does not exist, create it using `py -3.12 -m venv .venv` first. Expected revision `20261129_0002 (head)`. If Alembic reports a missing or unknown revision, stop. Do not stamp, reset or drop a populated database to force it. Test http://localhost:8000/docs, `/api/health`, `/api/budgets?month=2026-11`, `/api/reports?start=2026-11-01&end=2026-11-30`.

## 4. Frontend

Open a second terminal at the existing project root. Ensure frontend `.env.local` uses the intended backend URL.

```powershell
cd frontend
pnpm install --no-frozen-lockfile
pnpm update next eslint-config-next react react-dom
pnpm typecheck
pnpm build
pnpm dev
```

Open http://localhost:3000. If your existing dev server uses another port, configure `FRONTEND_URL` to match. Validate each of the five pages, the existing transaction, editing and deleting a test transaction, budget create/update/delete and usage calculation, report date presets and exports, settings theme persistence and mobile layout.

## 5. Deploy to your existing GitHub, Railway and Vercel services

After local verification, from project root:

```powershell
git status --short
git diff
git add backend frontend docs README.md
git diff --cached --stat
git status
git commit -m "Add Spendly V2 navigation, budgets, reports and settings"
git push
```

Make sure no secrets, virtual environment or node_modules are staged. If your Git remote or branch is different, use the existing configured remote and deployed branch. Do not reinitialize Git or force-push. If auto-deployment is enabled, Railway and Vercel may deploy in parallel. For a controlled release, pause the frontend auto-deploy or use preview deployment, wait for API migrations and test before promoting frontend. The V1 API remains compatible.

Railway: existing backend service > Settings: root `/backend`; keep existing DATABASE_URL reference and FRONTEND_URL. Dockerfile already runs `alembic upgrade head` before Uvicorn. If a custom start command bypasses migrations, configure pre-deploy `alembic upgrade head` or use start `sh -c 'alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}'`. Use one migration runner. Check build/deploy logs, then `/api/health`, `/docs`, `/api/budgets?month=2026-11` and `/api/reports?start=2026-11-01&end=2026-11-30` on the existing public API host. Existing transactions should still appear. Vercel: keep root `frontend` and existing `NEXT_PUBLIC_API_URL`; deploy the new commit. Test public pages. If frontend deploys before backend, report and budget pages may briefly show errors; retry after API deployment. Do not change your existing public URL unless necessary.

Rollback: redeploy the previous application commit if needed; the new table is additive and V1 does not use it. Do not downgrade the database casually because that would delete saved budgets. No account credentials were used or live deployment performed when preparing this update.
