# Spendly architecture

## System overview

Spendly is a single-dataset personal finance MVP. Its browser UI is a Next.js application; its REST API is a separate FastAPI service; and transaction records are stored in PostgreSQL. Authentication and multiple users are explicitly outside the MVP, so a public demo must contain synthetic data only.

```text
Browser
  -> Vercel: Next.js / React / TypeScript
  -> HTTPS REST + JSON
  -> Render: Python / FastAPI
  -> Pydantic validation
  -> Service + repository layers
  -> SQLAlchemy 2 + psycopg 3
  -> Neon PostgreSQL
```

## Backend responsibilities

- `api/routes`: HTTP methods, path/query parameters, and status codes.
- `schemas`: Pydantic request validation and category/type rules.
- `repositories`: SQLAlchemy queries and persistence.
- `services`: response serialization and domain helpers.
- `models`: database tables and constraints.
- `db`: engine, session factory, and declarative metadata.
- `core`: environment-based configuration.

## Transaction rules

- `INCOME` categories: Salary, Freelance, Investment, Other income.
- `EXPENSE` categories: Food, Transport, Shopping, Housing, Entertainment, Bills, Other expense.
- Title is trimmed and 1–80 characters.
- Amount is a positive Decimal with at most 2 fractional digits and 14 total digits.
- The database stores money in `NUMERIC(14,2)`.
- The date is required and stored as a SQL `DATE`.
- Database constraints backstop API validation.

## Dashboard calculation

`totalIncome` is the sum of income records; `totalExpenses` is the sum of expense records; `balance = totalIncome - totalExpenses`. The cards are all-time totals. Transaction list filters do not modify those cards.

## Error handling and security

The API returns JSON error objects. Validation is HTTP 400, missing records are 404, successful delete is 204, and unexpected failures are 500. Internal exceptions are logged server-side; no stack traces or credentials are exposed to the browser. CORS is restricted to the configured frontend origin(s).

## Hosting

- Frontend: Vercel.
- Backend: Render.
- PostgreSQL: Neon.
- Local development: Docker Compose PostgreSQL.
