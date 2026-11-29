from datetime import timezone
from decimal import Decimal

from app.models.transaction import Transaction


def serialize_transaction(transaction: Transaction) -> dict:
    created_at = transaction.created_at
    updated_at = transaction.updated_at
    # PostgreSQL returns timezone-aware timestamps; SQLite test runs may return naive ones.
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    if updated_at.tzinfo is None:
        updated_at = updated_at.replace(tzinfo=timezone.utc)
    return {
        "id": str(transaction.id),
        "title": transaction.title,
        "amount": format(Decimal(transaction.amount), ".2f"),
        "type": transaction.type.value,
        "category": transaction.category,
        "date": transaction.date.isoformat(),
        "createdAt": created_at.isoformat(),
        "updatedAt": updated_at.isoformat(),
    }
