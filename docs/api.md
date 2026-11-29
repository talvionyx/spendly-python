# Spendly REST API

Base URL locally: `http://localhost:8000`. All routes use JSON except the `204 No Content` delete response.

## Endpoints

| Method | Path | Behavior |
|---|---|---|
| GET | `/api/health` | Returns API/database health |
| GET | `/api/transactions` | Lists transactions; optional `type=INCOME|EXPENSE` and `category=Food` filters |
| GET | `/api/transactions/{id}` | Returns one transaction |
| POST | `/api/transactions` | Creates a transaction |
| PUT | `/api/transactions/{id}` | Replaces transaction fields |
| DELETE | `/api/transactions/{id}` | Deletes a transaction |
| GET | `/api/transactions/summary` | Returns all-time income, expenses, and balance |

## Create/update request

```json
{
  "title": "Groceries",
  "amount": "45.90",
  "type": "EXPENSE",
  "category": "Food",
  "date": "2026-11-24"
}
```

`amount` should be sent as a decimal string. It must be greater than zero and have no more than two decimal places. Categories must match the selected type.

## Transaction response

Successful create returns HTTP 201; get and update return HTTP 200. The response body is wrapped in `data` and includes `id`, `title`, `amount`, `type`, `category`, `date`, `createdAt`, and `updatedAt`. The amount is serialized as a decimal string.

## Summary response

```json
{
  "totalIncome": "4500.00",
  "totalExpenses": "1850.00",
  "balance": "2650.00"
}
```

## List response

```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Groceries",
      "amount": "45.90",
      "type": "EXPENSE",
      "category": "Food",
      "date": "2026-11-24",
      "createdAt": "2026-11-24T12:00:00+00:00",
      "updatedAt": "2026-11-24T12:00:00+00:00"
    }
  ]
}
```

## Error response

```json
{
  "error": {
    "message": "Transaction not found"
  }
}
```

Validation errors return HTTP 400 and may include a `details` array. Missing records return 404. Delete returns HTTP 204 with an empty body. Health returns HTTP 200 with `{ "status": "ok" }` when the database can be queried, or HTTP 503 when it cannot.

## V2 additional endpoints

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/budgets?month=YYYY-MM` | List category budgets, actual expenses and remaining amount |
| PUT | `/api/budgets/{month}/{category}` | Create or update a category limit (`{"amount":"300.00"}`) |
| DELETE | `/api/budgets/{month}/{category}` | Delete a limit without deleting transactions |
| GET | `/api/reports?start=YYYY-MM-DD&end=YYYY-MM-DD` | Decimal totals, expense categories and daily income/expenses (inclusive, max 367 days) |

Only the predefined expense categories are valid for budgets. One budget per category per calendar month. All amounts are serialized as strings; reports use transaction date, not creation date. Settings are stored locally in the browser. Existing transaction routes and response contracts are unchanged.
