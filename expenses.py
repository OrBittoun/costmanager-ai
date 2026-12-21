#Define what an expense can do -> logic 

from decimal import Decimal, ROUND_HALF_UP
from models import Transaction, TransactionDB, TransactionType


def summarize_transaction_objects(transactions: list[Transaction | TransactionDB] ) -> dict:

    income_count = 0
    expense_count=0

    total_income = Decimal("0.00")
    total_expenses = Decimal("0.00")

    for transaction in transactions:
        if transaction.amount < 0:
            raise ValueError("Transaction amount cannot be negative")
        
        if transaction.type== TransactionType.INCOME:
            income_count += 1
            total_income += transaction.amount

        elif transaction.type== TransactionType.EXPENSE:
            expense_count += 1
            total_expenses += transaction.amount


    if income_count > 0:
        income_average = (total_income / income_count).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP)
    else:
        income_average = Decimal("0.00")

    if expense_count > 0:
        expense_average = (total_expenses / expense_count).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP)

    else:
        expense_average = Decimal("0.00")

    balance= total_income-total_expenses 

    return {
        "total_income": total_income,
        "total_expenses": total_expenses,
        "income_count": income_count,
        "expense_count" : expense_count ,
        "income_average": income_average ,
        "expense_average": expense_average,
        "balance": balance
    }