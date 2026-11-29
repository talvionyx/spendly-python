from datetime import date, datetime
from decimal import Decimal
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.transaction import TransactionType

INCOME_CATEGORIES = {"Salary", "Freelance", "Investment", "Other income"}
EXPENSE_CATEGORIES = {
    "Food", "Transport", "Shopping", "Housing", "Entertainment", "Bills", "Other expense"
}


class TransactionWrite(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: Annotated[str, Field(min_length=1, max_length=80)]
    amount: Annotated[Decimal, Field(gt=Decimal("0"), max_digits=14, decimal_places=2)]
    type: TransactionType
    category: Annotated[str, Field(min_length=1, max_length=40)]
    date: date

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Title is required")
        return value

    @field_validator("amount", mode="before")
    @classmethod
    def amount_must_be_decimal_input(cls, value):
        if isinstance(value, bool):
            raise ValueError("Amount must be a positive number")
        return value

    @model_validator(mode="after")
    def category_must_match_type(self):
        allowed = INCOME_CATEGORIES if self.type == TransactionType.INCOME else EXPENSE_CATEGORIES
        if self.category not in allowed:
            raise ValueError("Choose a category that matches the transaction type")
        return self

