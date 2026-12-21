from fastapi import APIRouter, HTTPException,Query
from schemas import TransactionCreate
from services import expense_service
from sqlalchemy.orm import Session
from database import engine
from models import TransactionType


router = APIRouter()


@router.get("/transactions")
def get_transactions(transaction_type: TransactionType | None = None, category: str | None = None, year: int | None = Query(default=None,ge=1,le=9998), month: int | None = Query(default=None,ge=1,le=12)):
    with Session(engine) as session:
        try:
            return expense_service.get_all_transactions(session,transaction_type,category,year,month)
        except ValueError as e : 
            raise HTTPException(status_code=400,detail=str(e))


@router.get("/transactions/summary")
def get_summary(transaction_type: TransactionType | None = None, category: str | None = None, year: int | None = Query(default=None,ge=1,le=9998), month: int | None = Query(default=None,ge=1,le=12)):
    with Session(engine) as session:
        try:
            return expense_service.get_transaction_summary(session,transaction_type ,category,year,month)
        except ValueError as e:
            raise HTTPException(status_code=400,detail=str(e))


@router.get("/transactions/{transaction_id}")
def get_transaction(transaction_id: int):
    with Session(engine) as session:
        transaction = expense_service.get_transaction_by_id(session, transaction_id)
        if transaction is None:
            raise HTTPException(status_code=404, detail="Transaction not found")
        return transaction


@router.post("/transactions", status_code=201)
def create_transaction(data: TransactionCreate):
    with Session(engine) as session:
        return expense_service.create_transaction(
            session=session,
            amount=data.amount,
            category=data.category,
            description=data.description,
            type=data.type,
            transaction_date=data.transaction_date


        )


@router.delete("/transactions/{transaction_id}", status_code=200)
def delete_transaction(transaction_id: int):
    with Session(engine) as session:
        deleted = expense_service.delete_transaction(session, transaction_id)

    if deleted == True:
        return {"message": "Transaction deleted successfully"}

    raise HTTPException(status_code=404, detail="Transaction not found")


@router.put("/transactions/{transaction_id}", status_code=200)
def update_transaction(transaction_id: int, data: TransactionCreate):
    with Session(engine) as session:
        transaction = expense_service.update_transaction(
            session=session,
            transaction_id=transaction_id,
            amount=data.amount,
            category=data.category,
            description=data.description,
            transaction_type=data.type,
            transaction_date=data.transaction_date
        )

    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")

    return transaction