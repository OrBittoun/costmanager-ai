import pytest
from decimal import Decimal
from datetime import date
from expenses import summarize_transaction_objects
from models import Transaction, TransactionType


@pytest.fixture
def temporary_transactions():
    return [
        Transaction(1, Decimal("120.00"), "food", "Lunch", TransactionType.EXPENSE, date(2026, 12, 1)),
        Transaction(2, Decimal("80.00"), "transport", "Bus", TransactionType.EXPENSE, date(2026, 12, 2)),
        Transaction(3, Decimal("100.00"), "food", "Coffee", TransactionType.EXPENSE, date(2026, 12, 3))
    ]


def test_temporary_transactions(temporary_transactions):
    result = summarize_transaction_objects(temporary_transactions)

    assert result["expense_count"] == 3
    assert result["total_expenses"] == Decimal("300.00")
    assert result["expense_average"] == Decimal("100.00")
    assert result["balance"] == Decimal("-300.00")


@pytest.fixture
def sample_transactions():
    return [
        Transaction(1, Decimal("120.00"), "food", "Lunch", TransactionType.EXPENSE, date(2026, 12, 1)),
        Transaction(2, Decimal("80.00"), "transport", "Bus", TransactionType.EXPENSE, date(2026, 12, 2)),
        Transaction(3, Decimal("50.00"), "food", "Coffee", TransactionType.EXPENSE, date(2026, 12, 3))
    ]


def test_expenses_only(sample_transactions):
    result = summarize_transaction_objects(sample_transactions)

    assert result["expense_count"] == 3
    assert result["total_expenses"] == Decimal("250.00")
    assert result["expense_average"] == Decimal("83.33")
    assert result["income_count"] == 0
    assert result["total_income"] == Decimal("0.00")
    assert result["income_average"] == Decimal("0.00")
    assert result["balance"] == Decimal("-250.00")


def test_empty_transactions():
    transactions = []

    result = summarize_transaction_objects(transactions)

    assert result["income_count"] == 0
    assert result["expense_count"] == 0
    assert result["total_income"] == Decimal("0.00")
    assert result["total_expenses"] == Decimal("0.00")
    assert result["income_average"] == Decimal("0.00")
    assert result["expense_average"] == Decimal("0.00")
    assert result["balance"] == Decimal("0.00")


def test_income_only():
    transactions = [
        Transaction(1, Decimal("12000.00"), "salary", "Salary", TransactionType.INCOME, date(2026, 12, 1)),
        Transaction(2, Decimal("2000.00"), "freelance", "Project", TransactionType.INCOME, date(2026, 12, 15))
    ]

    result = summarize_transaction_objects(transactions)

    assert result["income_count"] == 2
    assert result["total_income"] == Decimal("14000.00")
    assert result["income_average"] == Decimal("7000.00")
    assert result["expense_count"] == 0
    assert result["total_expenses"] == Decimal("0.00")
    assert result["expense_average"] == Decimal("0.00")
    assert result["balance"] == Decimal("14000.00")


def test_summarize_transaction_objects(sample_transactions):
    transactions = sample_transactions + [
        Transaction(4, Decimal("1000.00"), "salary", "Salary", TransactionType.INCOME, date(2026, 12, 1))
    ]

    result = summarize_transaction_objects(transactions)

    assert result["income_count"] == 1
    assert result["expense_count"] == 3
    assert result["total_income"] == Decimal("1000.00")
    assert result["total_expenses"] == Decimal("250.00")
    assert result["income_average"] == Decimal("1000.00")
    assert result["expense_average"] == Decimal("83.33")
    assert result["balance"] == Decimal("750.00")


def test_negative_balance():
    transactions = [
        Transaction(1, Decimal("1000.00"), "salary", "Salary", TransactionType.INCOME, date(2026, 12, 1)),
        Transaction(2, Decimal("1500.00"), "housing", "Rent", TransactionType.EXPENSE, date(2026, 12, 2))
    ]

    result = summarize_transaction_objects(transactions)

    assert result["total_income"] == Decimal("1000.00")
    assert result["total_expenses"] == Decimal("1500.00")
    assert result["balance"] == Decimal("-500.00")


def test_decimal_precision():
    transactions = [
        Transaction(1, Decimal("0.10"), "food", "Test 1", TransactionType.EXPENSE, date(2026, 12, 1)),
        Transaction(2, Decimal("0.20"), "food", "Test 2", TransactionType.EXPENSE, date(2026, 12, 2))
    ]

    result = summarize_transaction_objects(transactions)

    assert result["expense_count"] == 2
    assert result["total_expenses"] == Decimal("0.30")
    assert result["expense_average"] == Decimal("0.15")
    assert result["balance"] == Decimal("-0.30")
    assert isinstance(result["total_expenses"], Decimal)
    assert isinstance(result["expense_average"], Decimal)
    assert isinstance(result["balance"], Decimal)