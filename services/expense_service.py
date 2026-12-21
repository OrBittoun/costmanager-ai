from sqlalchemy.orm import Session
from repositories import expense_repository
from decimal import Decimal,ROUND_HALF_UP
from models import TransactionDB,TransactionType
from expenses import summarize_transaction_objects
from datetime import date

def get_all_transactions(session: Session, transaction_type: TransactionType | None = None, category: str | None = None, year: int | None = None, month: int | None = None):
     start_date=None
     end_date=None

     if year is not None and month is not None:
          start_date,end_date=get_month_date_range(year,month)
     if year is not None and month is None: 
          start_date=date(year,1,1)
          end_date=date(year+1,1,1)
     if year is None and month is not None:
          raise ValueError("Year is required when month is provided")

     return expense_repository.get_all_transactions(session=session, transaction_type=transaction_type, category=category, start_date=start_date, end_date=end_date)

def get_transaction_by_id(session: Session, transaction_id: int):
    return expense_repository.get_transaction_by_id(session, transaction_id)

def get_transaction_summary(session: Session, transaction_type: TransactionType | None = None, category: str | None = None, year: int | None = None, month: int | None = None) -> dict:
     transactions = get_all_transactions(session,transaction_type,category,year,month)
     return summarize_transaction_objects(transactions)

def create_transaction(session:Session,amount:Decimal, category:str, description:str,type:TransactionType,transaction_date:date) -> TransactionDB:
     return expense_repository.create_transaction(session=session,amount=amount,category=category,description=description,type=type,transaction_date=transaction_date)

def update_transaction(session:Session, transaction_id: int, amount: Decimal, category: str, description: str,transaction_type:TransactionType,transaction_date:date):
     return expense_repository.update_transaction(session=session,transaction_id=transaction_id,amount=amount,category=category,description=description,transaction_type=transaction_type,transaction_date=transaction_date)

def delete_transaction(session:Session,transaction_id:int):
     return expense_repository.delete_transaction(session=session,transaction_id=transaction_id)

def get_month_date_range(year: int, month: int) -> tuple[date, date]:
     start_date= date(year,month,1)
     if start_date.month == 12 :
          end_date=date(year+1,1,1)
          return (start_date,end_date)
     end_date=date(year,month+1,1)
     return (start_date,end_date)

def get_monthly_analytics(session: Session, year: int):

    rows = expense_repository.get_monthly_totals(session, year)

    monthly_data = {}

    for month in range(1, 13):
        monthly_data[month] = {
            "month": month,
            "income": Decimal("0.00"),
            "expenses": Decimal("0.00"),
            "balance": Decimal("0.00")
        }

    for row in rows:

        month = int(row.month)

        if row.type == TransactionType.INCOME:
            monthly_data[month]["income"] = row.total

        elif row.type == TransactionType.EXPENSE:
            monthly_data[month]["expenses"] = row.total

    for month in monthly_data:

        monthly_data[month]["balance"] = (
            monthly_data[month]["income"]
            - monthly_data[month]["expenses"]
        )

    return list(monthly_data.values())

def get_category_analytics(session: Session, transaction_type: TransactionType, year: int, month: int):

    start_date, end_date = get_month_date_range(year, month)

    rows = expense_repository.get_category_totals(session, transaction_type, start_date, end_date)

    total_amount = Decimal("0.00")

    for row in rows:
        total_amount += row.total

    if total_amount == 0: #devide by zero
        return []

    categories = []

    for row in rows:

        percentage = (row.total / total_amount) * 100

        percentage = percentage.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        categories.append({
            "category": row.category,
            "total": row.total,
            "percentage": percentage
        })

    return categories