from AI.tool_validation import validate_transaction_args
from models import TransactionType
import pytest


def test_valid_transaction_arguments():
    result = validate_transaction_args({
        "transaction_type": "income",
        "category": "salary",
        "year": 2024,
        "month": 3,
    })

    assert result == {
        "transaction_type": TransactionType.INCOME,
        "category": "salary",
        "year": 2024,
        "month": 3,
    }


def test_empty_arguments():
    result = validate_transaction_args({})

    assert result == {
        "transaction_type": None,
        "category": None,
        "year": None,
        "month": None,
    }


def test_none_category():
    result = validate_transaction_args({"category": None})

    assert result == {
        "transaction_type": None,
        "category": None,
        "year": None,
        "month": None,
    }


def test_expense_transaction_type_conversion():
    result = validate_transaction_args({"transaction_type": "expense"})

    assert result["transaction_type"] is TransactionType.EXPENSE


def test_invalid_category_type():
    with pytest.raises(ValueError, match="Category must be a string"):
        validate_transaction_args({"category": 123})


def test_empty_category():
    with pytest.raises(ValueError, match="Category can't be empty"):
        validate_transaction_args({"category": ""})


def test_whitespace_category():
    with pytest.raises(ValueError, match="Category can't be empty"):
        validate_transaction_args({"category": " "})


def test_invalid_transaction_type():
    with pytest.raises(ValueError, match="Invalid transaction type"):
        validate_transaction_args({"transaction_type": "transfer"})


def test_invalid_transaction_type_value_type():
    with pytest.raises(ValueError, match="Invalid transaction type"):
        validate_transaction_args({"transaction_type": 123})


def test_invalid_year_type():
    with pytest.raises(ValueError, match="Year must be an integer"):
        validate_transaction_args({"year": "2024"})


def test_boolean_year_is_invalid():
    with pytest.raises(ValueError, match="Year must be an integer"):
        validate_transaction_args({"year": True})


@pytest.mark.parametrize("year", [0, 9999])
def test_year_out_of_range(year):
    with pytest.raises(ValueError, match="Year must be between 1 and 9998"):
        validate_transaction_args({"year": year})


def test_invalid_month_type():
    with pytest.raises(ValueError, match="Month must be an integer"):
        validate_transaction_args({"year": 2024, "month": "3"})


def test_boolean_month_is_invalid():
    with pytest.raises(ValueError, match="Month must be an integer"):
        validate_transaction_args({"year": 2024, "month": True})


@pytest.mark.parametrize("month", [0, 13])
def test_month_out_of_range(month):
    with pytest.raises(ValueError, match="Month must be between 1 and 12"):
        validate_transaction_args({"year": 2024, "month": month})


def test_month_requires_year():
    with pytest.raises(ValueError, match="year is required when month is provided"):
        validate_transaction_args({"month": 3})


def test_unexpected_argument():
    with pytest.raises(ValueError, match="Unexpected tool arguments"):
        validate_transaction_args({"category": "food", "amount": 500})


def test_invalid_params_type():
    with pytest.raises(ValueError, match="Tool arguments must be an object"):
        validate_transaction_args(["food"])
