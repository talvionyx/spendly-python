from datetime import date
from decimal import Decimal
from sqlalchemy import CheckConstraint, Date, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from app.db.base import Base


class Budget(Base):
    __tablename__ = "budgets"
    __table_args__ = (
        UniqueConstraint("month", "category", name="uq_budgets_month_category"),
        CheckConstraint("amount > 0", name="ck_budgets_amount_positive"),
        CheckConstraint("category IN ('Food', 'Transport', 'Shopping', 'Housing', 'Entertainment', 'Bills', 'Other expense')", name="ck_budgets_category"),
    )
    month: Mapped[date] = mapped_column(Date, primary_key=True)
    category: Mapped[str] = mapped_column(String(40), primary_key=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
