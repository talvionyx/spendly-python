from calendar import monthrange
from datetime import date
from decimal import Decimal
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.budget import Budget
from app.models.transaction import Transaction, TransactionType
from app.schemas.transaction import EXPENSE_CATEGORIES

router = APIRouter(prefix="/api", tags=["budgets and reports"])


def month_start(month: str) -> date:
    try:
        start = date.fromisoformat(month + "-01")
        if start.strftime("%Y-%m") != month:
            raise ValueError()
        return start
    except ValueError as exc:
        raise HTTPException(400, "Month must use YYYY-MM format") from exc


def money(value: Decimal) -> str:
    return format(value, ".2f")


def period_rows(db: Session, start: date, end: date):
    return db.execute(select(Transaction.date, Transaction.type, Transaction.category, func.sum(Transaction.amount)).where(Transaction.date >= start, Transaction.date <= end).group_by(Transaction.date, Transaction.type, Transaction.category)).all()


def month_end(start: date) -> date:
    return start.replace(day=monthrange(start.year, start.month)[1])


class BudgetWrite(BaseModel):
    amount: Annotated[Decimal, Field(gt=0, max_digits=14, decimal_places=2)]

    @field_validator("amount", mode="before")
    @classmethod
    def reject_boolean(cls, value):
        if isinstance(value, bool):
            raise ValueError("Amount must be a positive decimal")
        return value


def check_category(category: str):
    if category not in EXPENSE_CATEGORIES:
        raise HTTPException(400, "Choose a valid expense category")


@router.get("/budgets")
def get_budgets(month: str, db: Session = Depends(get_db)):
    start = month_start(month)
    spent = {category: Decimal(0) for category in EXPENSE_CATEGORIES}
    for _, kind, category, amount in period_rows(db, start, month_end(start)):
        if kind == TransactionType.EXPENSE:
            spent[category] += amount
    budgets = db.scalars(select(Budget).where(Budget.month == start).order_by(Budget.category)).all()
    return {"data": [{"month": month, "category": b.category, "amount": money(b.amount), "spent": money(spent[b.category]), "remaining": money(b.amount - spent[b.category])} for b in budgets]}


@router.put("/budgets/{month}/{category}")
def save_budget(month: str, category: str, payload: BudgetWrite, db: Session = Depends(get_db)):
    start = month_start(month)
    check_category(category)
    row = db.get(Budget, (start, category))
    if row is None:
        db.add(Budget(month=start, category=category, amount=payload.amount))
    else:
        row.amount = payload.amount
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(400, "Budget could not be saved. Please retry.") from exc
    return {"data": {"month": month, "category": category, "amount": money(payload.amount)}}


@router.delete("/budgets/{month}/{category}", status_code=204)
def delete_budget(month: str, category: str, db: Session = Depends(get_db)):
    start = month_start(month)
    check_category(category)
    row = db.get(Budget, (start, category))
    if row is None:
        raise HTTPException(404, "Budget not found")
    db.delete(row)
    db.commit()
    return Response(status_code=204)


@router.get("/reports")
def report(start: date, end: date, db: Session = Depends(get_db)):
    if end < start or (end - start).days > 366:
        raise HTTPException(400, "Choose a valid date range of at most 367 days")
    totals = {TransactionType.INCOME: Decimal(0), TransactionType.EXPENSE: Decimal(0)}
    categories: dict[str, Decimal] = {}
    days: dict[date, dict[TransactionType, Decimal]] = {}
    for day, kind, category, amount in period_rows(db, start, end):
        totals[kind] += amount
        daily = days.setdefault(day, {TransactionType.INCOME: Decimal(0), TransactionType.EXPENSE: Decimal(0)})
        daily[kind] += amount
        if kind == TransactionType.EXPENSE:
            categories[category] = categories.get(category, Decimal(0)) + amount
    income, expenses = totals[TransactionType.INCOME], totals[TransactionType.EXPENSE]
    return {"totalIncome": money(income), "totalExpenses": money(expenses), "balance": money(income - expenses), "categories": [{"category": k, "amount": money(v)} for k, v in sorted(categories.items(), key=lambda pair: (-pair[1], pair[0]))], "trend": [{"date": day.isoformat(), "income": money(values[TransactionType.INCOME]), "expenses": money(values[TransactionType.EXPENSE])} for day, values in sorted(days.items())]}
