# Architecture (V2)

Browser → Next.js pages → HTTP/JSON → FastAPI → SQLAlchemy/psycopg → PostgreSQL. The frontend renders totals and charts returned from the server; all-time dashboard totals are unaffected by transaction-list filters. Reports and budget usage use inclusive calendar-date ranges. SQL aggregates and Python Decimal preserve money precision. Browser charts are presentation only.

- `frontend/src/app`: route files for Dashboard, Transactions, Budgets, Reports, Settings.
- `frontend/src/components`: shell, existing reusable transaction modal, shared finance page, report panel and UI primitives.
- `backend/app/api/routes`: transaction and health routes retained; insights routes add budgets and reports.
- `backend/app/models`: existing transactions plus budgets.
- `backend/migrations`: original initial migration plus additive V2 budget migration.
- Railway PostgreSQL + FastAPI, Vercel frontend, GitHub source. For local access use public database URL and for hosted API private URL. Settings theme lives in browser storage. No authentication: shared demo data only.
