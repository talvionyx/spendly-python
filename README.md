# Spendly 2.0

A lightweight single-user personal finance dashboard with separate Dashboard, Transactions, Budgets, Reports and Settings pages. V2 extends the original Python edition rather than replacing its transaction API or database schema.

## Stack

Next.js 15, React 19, TypeScript, Tailwind CSS, Radix/shadcn-style UI primitives, Lucide icons; FastAPI, Pydantic, SQLAlchemy 2, psycopg 3, Alembic, PostgreSQL; pytest and HTTPX. Charts are built using CSS with accessible labels and a daily report table, not a charting dependency. Railway hosts the API and database; Vercel hosts the frontend. No local Docker or Neon is needed.

## Features

- Dashboard: all-time income, expenses and balance, current-month trend and category chart, five recent matching transactions.
- Transactions: CRUD, existing type/category API filters, browser-side search, date range and sorting.
- Budgets: monthly category limits, create/update/delete and actual expense spending, remaining amount and progress. Deleting a limit does not delete transactions.
- Reports: week-to-date range (last seven days), month-to-date, year-to-date or custom dates (up to 367 inclusive days), totals, daily chart, category donut and daily CSV export (active dates only).
- Settings: light/dark preference stored in this browser, CSV export of all transactions, fixed USD information.
- Single shared dataset, no login, bank integrations, payment processing, multi-currency, automated alerts or native apps. Public demo only; do not enter private financial information. Settings do not sync between browsers.

## Upgrade an existing deployment (recommended)

Use `spendly-v2-update.zip` if you have an existing V1 Python repository. Back up your local changes and database before updating. Keep the original Git repository, `.env`, `.env.local`, database URL, Railway project and Vercel project. The update contains only changed/new files, with no credentials or `.git` folder. Review differences before committing. It overwrites some source files and package.json; merge any local customizations in those files. It does not overwrite your database connection module or existing migration.

See `docs/upgrade-v2.md` for exact Windows commands and release steps.

## Fresh local installation (Windows PowerShell)

Create or reuse Railway PostgreSQL. For your Windows computer use `DATABASE_PUBLIC_URL` from the database service, not a `railway.internal` host. In `backend/.env` set `DATABASE_URL`, `FRONTEND_URL=http://localhost:3000`, `APP_ENV=development`. Never commit credentials. Use a separate database for development if practical.

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env # only if the file does not already exist; edit credentials
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Verify http://localhost:8000/api/health and http://localhost:8000/docs. In a separate terminal in the project root:

```powershell
cd frontend
Copy-Item .env.example .env.local # only if the file does not already exist
pnpm install --no-frozen-lockfile
pnpm update next eslint-config-next react react-dom
pnpm typecheck
pnpm build
pnpm dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:8000` in `.env.local`. Visit http://localhost:3000. The root redirects to `/dashboard`. Use a supported Node LTS and compatible pnpm. Commit the generated pnpm lockfile after checking the build. Resolve a currently patched Next.js 15 release before publishing; do not deploy the original 15.5.6 version. Check https://nextjs.org/support-policy and npm audit output.

## Production

Use the same existing Railway FastAPI and PostgreSQL services and Vercel frontend. Railway backend root `/backend`; Vercel root `frontend`. For Railway backend `DATABASE_URL=${{Postgres.DATABASE_URL}}` (actual database service name), `FRONTEND_URL` is the actual Vercel origin, `APP_ENV=production`. The existing backend Dockerfile runs migrations on startup unless overridden. Prefer Railway pre-deploy `alembic upgrade head` and start `uvicorn app.main:app --host 0.0.0.0 --port $PORT` when supported; otherwise the existing Dockerfile command works for a single backend replica. Vercel `NEXT_PUBLIC_API_URL` is the public backend origin. No trailing slash or `/api` suffix. Verify backend deploy and new routes before promoting the frontend. No database replacement.

## Database and API

Existing `transactions` migration `20261128_0001` is unchanged. Additive migration `20261129_0002` creates `budgets` with month/category primary key and positive decimal amount. The transaction table remains intact. Money remains decimal in PostgreSQL/Python and is serialized as decimal strings. Browser charts convert only display values to numbers.

See `docs/api.md` for routes. FastAPI `/docs` is the interactive API documentation.

## Tests and limitations

Run `python -m pytest -q` from `backend` using its virtual environment. Eight backend tests passed in an isolated SQLite test environment; an SQLite migration upgrade preserved a previously inserted transaction. PostgreSQL migration SQL was also generated offline (not executed on a live PostgreSQL server). Frontend TS/TSX transpilation syntax checks passed; npm registry DNS was unavailable in the build environment, so dependency installation, full typechecking, production build and browser testing are required on your computer. No production deployment was performed. No historical Git commits were created.
