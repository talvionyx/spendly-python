from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.transaction import TransactionType
from app.repositories import transactions as repository
from app.schemas.transaction import TransactionWrite
from app.services.transactions import serialize_transaction

router = APIRouter(prefix="/api/transactions", tags=["transactions"])


@router.get("/summary")
def transaction_summary(db: Session = Depends(get_db)):
    return repository.get_summary(db)


@router.get("")
def list_transactions(
    type: TransactionType | None = Query(default=None),
    category: str | None = Query(default=None, min_length=1, max_length=40),
    db: Session = Depends(get_db),
):
    rows = repository.list_transactions(db, type, category)
    return {"data": [serialize_transaction(row) for row in rows]}


@router.get("/{transaction_id}")
def get_transaction(transaction_id: UUID, db: Session = Depends(get_db)):
    transaction = repository.get_transaction(db, transaction_id)
    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return {"data": serialize_transaction(transaction)}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_transaction(payload: TransactionWrite, db: Session = Depends(get_db)):
    try:
        transaction = repository.create_transaction(db, payload.model_dump())
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail="Transaction data violates a database constraint") from exc
    return {"data": serialize_transaction(transaction)}


@router.put("/{transaction_id}")
def update_transaction(
    transaction_id: UUID,
    payload: TransactionWrite,
    db: Session = Depends(get_db),
):
    transaction = repository.get_transaction(db, transaction_id)
    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    try:
        updated = repository.update_transaction(db, transaction, payload.model_dump())
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail="Transaction data violates a database constraint") from exc
    return {"data": serialize_transaction(updated)}


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(transaction_id: UUID, db: Session = Depends(get_db)):
    transaction = repository.get_transaction(db, transaction_id)
    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    repository.delete_transaction(db, transaction)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
