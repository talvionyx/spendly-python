from uuid import UUID


def payload(**overrides):
    values = {
        "title": "Monthly salary",
        "amount": "4500.00",
        "type": "INCOME",
        "category": "Salary",
        "date": "2026-11-28",
    }
    values.update(overrides)
    return values


def test_health_check(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_create_list_and_summary(client):
    created_income = client.post("/api/transactions", json=payload())
    assert created_income.status_code == 201
    income = created_income.json()["data"]
    assert income["amount"] == "4500.00"
    assert income["type"] == "INCOME"
    UUID(income["id"])

    created_expense = client.post(
        "/api/transactions",
        json=payload(title="Groceries", amount="1850.00", type="EXPENSE", category="Food"),
    )
    assert created_expense.status_code == 201

    summary = client.get("/api/transactions/summary").json()
    assert summary == {
        "totalIncome": "4500.00",
        "totalExpenses": "1850.00",
        "balance": "2650.00",
    }

    filtered = client.get("/api/transactions", params={"type": "EXPENSE", "category": "Food"})
    assert filtered.status_code == 200
    assert len(filtered.json()["data"]) == 1
    assert filtered.json()["data"][0]["title"] == "Groceries"


def test_get_update_and_delete(client):
    created = client.post("/api/transactions", json=payload())
    transaction_id = created.json()["data"]["id"]

    fetched = client.get(f"/api/transactions/{transaction_id}")
    assert fetched.status_code == 200

    updated = client.put(
        f"/api/transactions/{transaction_id}",
        json=payload(title="Updated salary", amount="5000.00"),
    )
    assert updated.status_code == 200
    assert updated.json()["data"]["title"] == "Updated salary"
    assert updated.json()["data"]["amount"] == "5000.00"

    deleted = client.delete(f"/api/transactions/{transaction_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/transactions/{transaction_id}").status_code == 404


def test_validation_rejects_invalid_amount_and_category(client):
    invalid_amount = client.post("/api/transactions", json=payload(amount="0"))
    assert invalid_amount.status_code == 400
    assert "error" in invalid_amount.json()

    invalid_category = client.post(
        "/api/transactions",
        json=payload(type="INCOME", category="Food"),
    )
    assert invalid_category.status_code == 400
    assert "error" in invalid_category.json()


def test_missing_title_is_rejected(client):
    values = payload()
    values.pop("title")
    response = client.post("/api/transactions", json=values)
    assert response.status_code == 400
    assert response.json()["error"]["message"] == "title is required"
