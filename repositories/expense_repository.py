from sqlalchemy import select, func, extract
from sqlalchemy.orm import Session
from models import TransactionDB,TransactionType
from decimal import Decimal
from datetime import date

def get_transaction_by_id(session: Session, transaction_id: int) -> TransactionDB | None:

    statement= select(TransactionDB).where (TransactionDB.id ==transaction_id)
    transaction = session.scalar(statement)
    if transaction is None:
        return None
    return transaction

def get_all_transactions(session: Session, transaction_type: TransactionType | None = None, category: str | None = None, start_date: date | None = None, end_date: date | None = None) -> list[TransactionDB]:

    statement = select(TransactionDB)

    if transaction_type is not None:
        statement = statement.where(TransactionDB.type == transaction_type)

    if category is not None:
        statement = statement.where(TransactionDB.category == category)

    if start_date is not None:
        statement = statement.where(TransactionDB.transaction_date >= start_date)

    if end_date is not None:
        statement = statement.where(TransactionDB.transaction_date < end_date)

    statement = statement.order_by(TransactionDB.id)
    transactions = session.scalars(statement).all()
    return transactions

def create_transaction(session: Session, amount: Decimal, category: str, description: str,type:TransactionType,transaction_date:date) -> TransactionDB:

    new_transaction= TransactionDB(
        amount=amount,
        category= category,
        description= description,
        type=type,
        transaction_date=transaction_date
    )
    session.add(new_transaction)
    session.commit()
    session.refresh(new_transaction)
    return new_transaction

def update_transaction(session: Session, transaction_id: int, amount: Decimal, category: str, description: str,transaction_type:TransactionType,transaction_date:date) -> TransactionDB | None:
    statement= select(TransactionDB).where (TransactionDB.id ==transaction_id)
    transaction = session.scalar(statement)
    if transaction is None:
        return None
    transaction.amount=amount
    transaction.category=category
    transaction.description=description
    transaction.type=transaction_type
    transaction.transaction_date = transaction_date

    session.commit()
    session.refresh(transaction)
    return transaction 

def delete_transaction(session: Session, transaction_id: int) -> bool:
    statement= select(TransactionDB).where (TransactionDB.id ==transaction_id)
    transaction = session.scalar(statement)
    if transaction is None:
            return False
    session.delete(transaction)
    session.commit()
    return True

def get_monthly_totals(session: Session, year: int):

    start_date = date(year, 1, 1)
    end_date = date(year + 1, 1, 1)

    month = extract("month", TransactionDB.transaction_date)

    statement = (
        select(
            month.label("month"),  #month number 
            TransactionDB.type,
            func.sum(TransactionDB.amount).label("total") #summing the amounts
        )
        .where(TransactionDB.transaction_date >= start_date)
        .where(TransactionDB.transaction_date < end_date)
        .group_by(month, TransactionDB.type)
        .order_by(month)
    )

    return session.execute(statement).all()

def get_category_totals(session: Session, transaction_type: TransactionType, start_date: date, end_date: date):

    total = func.sum(TransactionDB.amount).label("total")

    statement = (
        select(
            TransactionDB.category,
            total
        )
        .where(TransactionDB.type == transaction_type)
        .where(TransactionDB.transaction_date >= start_date)
        .where(TransactionDB.transaction_date < end_date)
        .group_by(TransactionDB.category)
        .order_by(total.desc())
    )

    return session.execute(statement).all()