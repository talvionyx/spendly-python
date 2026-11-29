from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.transaction import Transaction, TransactionType


def list_transactions(db: Session, transaction_type: TransactionType | None, category: str | None):
    statement = select(Transaction)
    if transaction_type is not None:
        statement = statement.where(Transaction.type == transaction_type)
    if category:
        statement = statement.where(Transaction.category == category)
    statement = statement.order_by(Transaction.date.desc(), Transaction.created_at.desc())
    return list(db.scalars(statement).all())


def get_transaction(db: Session, transaction_id: UUID) -> Transaction | None:
    return db.get(Transaction, transaction_id)


def create_transaction(db: Session, values: dict) -> Transaction:
    transaction = Transaction(**values)
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


def update_transaction(db: Session, transaction: Transaction, values: dict) -> Transaction:
    for key, value in values.items():
        setattr(transaction, key, value)
    db.commit()
    db.refresh(transaction)
    return transaction


def delete_transaction(db: Session, transaction: Transaction) -> None:
    db.delete(transaction)
    db.commit()


def get_summary(db: Session) -> dict[str, str]:
    income = db.scalar(
        select(func.coalesce(func.sum(Transaction.amount), 0)).where(
            Transaction.type == TransactionType.INCOME
        )
    )
    expenses = db.scalar(
        select(func.coalesce(func.sum(Transaction.amount), 0)).where(
            Transaction.type == TransactionType.EXPENSE
        )
    )
    total_income = Decimal(income or 0).quantize(Decimal("0.01"))
    total_expenses = Decimal(expenses or 0).quantize(Decimal("0.01"))
    balance = (total_income - total_expenses).quantize(Decimal("0.01"))
    return {
        "totalIncome": format(total_income, ".2f"),
        "totalExpenses": format(total_expenses, ".2f"),
        "balance": format(balance, ".2f"),
    }
