from models import Transaction, TransactionType
from decimal import Decimal
from datetime import date
import pytest


def test_valid_transaction():
    transaction = Transaction(
        id=1,
        amount=Decimal("120.00"),
        category="food",
        description="lunch",
        type=TransactionType.EXPENSE,
        transaction_date=date(2026, 12, 1)
    )

    #using assert for validation the object created succesfuly
    assert transaction.id == 1
    assert transaction.amount == Decimal("120.00")
    assert isinstance(transaction.amount, Decimal)
    assert transaction.category == "food"
    assert transaction.description == "lunch"
    assert transaction.type == TransactionType.EXPENSE
    assert transaction.transaction_date == date(2026, 12, 1)


#using raise to validate errors happening
def test_negative_amount():
    with pytest.raises(ValueError):
        Transaction(
            id=1,
            amount=Decimal("-120.00"),
            category="food",
            description="lunch",
            type=TransactionType.EXPENSE,
            transaction_date=date(2026, 12, 1)
        )


def test_zero_amount():
    with pytest.raises(ValueError):
        Transaction(
            id=1,
            amount=Decimal("0.00"),
            category="food",
            description="lunch",
            type=TransactionType.EXPENSE,
            transaction_date=date(2026, 12, 1)
        )


def test_empty_category():
    with pytest.raises(ValueError):
        Transaction(
            id=1,
            amount=Decimal("10.00"),
            category="",
            description="lunch",
            type=TransactionType.EXPENSE,
            transaction_date=date(2026, 12, 1)
        )


def test_empty_description():
    with pytest.raises(ValueError):
        Transaction(
            id=1,
            amount=Decimal("10.00"),
            category="food",
            description="",
            type=TransactionType.EXPENSE,
            transaction_date=date(2026, 12, 1)
        )


def test_valid_income():
    transaction = Transaction(
        id=2,
        amount=Decimal("12500.00"),
        category="salary",
        description="Monthly salary",
        type=TransactionType.INCOME,
        transaction_date=date(2026, 12, 1)
    )

    assert transaction.amount == Decimal("12500.00")
    assert transaction.type == TransactionType.INCOME


def test_invalid_transaction_type():
    with pytest.raises(ValueError):
        Transaction(
            id=1,
            amount=Decimal("120.00"),
            category="food",
            description="lunch",
            type="payment",
            transaction_date=date(2026, 12, 1)
        )