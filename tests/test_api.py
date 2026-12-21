#testing the api connecting succesfuly 

import pytest
from decimal import Decimal
from datetime import date
from fastapi.testclient import TestClient
from main import app
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from models import Base, TransactionDB, TransactionType
import routers.expenses as expenses_router
import routers.analytics as analytics_router


client = TestClient(app)


@pytest.fixture(autouse=True) #the fixture will run on every test
def restore_transactions(monkeypatch):
    test_engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )

    Base.metadata.create_all(bind=test_engine)

    monkeypatch.setattr(expenses_router, "engine", test_engine)
    monkeypatch.setattr(analytics_router, "engine", test_engine)

    original_transactions = [ #we save the original list 
        TransactionDB(
            amount=Decimal("120.00"),
            category="food",
            description="Lunch",
            type=TransactionType.EXPENSE,
            transaction_date=date(2024, 1, 15)
        ),
        TransactionDB(
            amount=Decimal("80.00"),
            category="transport",
            description="Bus",
            type=TransactionType.EXPENSE,
            transaction_date=date(2024, 2, 10)
        ),
        TransactionDB(
            amount=Decimal("50.00"),
            category="food",
            description="Cashback",
            type=TransactionType.INCOME,
            transaction_date=date(2025, 1, 20)
        )
    ]

    with Session(test_engine) as session:
        session.add_all(original_transactions)
        session.commit()

    yield #running the test

    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def test_health():
    response = client.get("/health") #here the client sends a get request 

    assert response.status_code == 200 #making sure the server return 200 
    assert response.json() == {"status" : "ok"} #making sure the function return status : ok as we expected


def test_get_transactions():
    response = client.get("/transactions")

    assert response.status_code == 200
    assert isinstance(response.json(), list) #making sure the api return a list 
    assert len(response.json()) == 3


def test_get_transaction_by_id():
    response = client.get("/transactions/1")

    assert response.status_code == 200
    assert response.json()["id"] == 1
    assert response.json()["type"] == "expense"
    assert response.json()["transaction_date"] == "2024-01-15"


def test_get_transaction_not_found():
    response = client.get("/transactions/999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Transaction not found"


def test_create_transaction():
    before_count = len(client.get("/transactions").json())

    response = client.post(
        "/transactions",
        json={
            "amount": 200,
            "category": "food",
            "description": "Dinner",
            "type": "expense",
            "transaction_date": "2024-03-15"
        }
    )

    after_count = len(client.get("/transactions").json())

    assert response.status_code == 201
    assert Decimal(str(response.json()["amount"])) == Decimal("200.00")
    assert response.json()["category"] == "food"
    assert response.json()["type"] == "expense"
    assert response.json()["transaction_date"] == "2024-03-15"
    assert after_count == before_count + 1


def test_create_transaction_negative_amount():
    response = client.post(
        "/transactions",
        json={
            "amount": -50,
            "category": "food",
            "description": "Dinner",
            "type": "expense",
            "transaction_date": "2024-03-15"
        }
    )

    assert response.status_code== 422 # 422 - validation error 
    assert "detail" in response.json() # if detail appear in the response - there's a validation error      


def test_create_transaction_missing_description():
    response = client.post(
        "/transactions",
        json={
            "amount": 200,
            "category": "food",
            "type": "expense",
            "transaction_date": "2024-03-15"
        }
    )

    assert response.status_code == 422
    assert "detail" in response.json()


def test_create_transaction_empty_category():
    response = client.post(
        "/transactions",
        json={
            "amount": 150,
            "category": "",
            "description": "Lunch",
            "type": "expense",
            "transaction_date": "2024-03-15"
        }
    )

    assert response.status_code == 422
    assert "detail" in response.json()


def test_delete_transaction():
    before_count = len(client.get("/transactions").json())

    response = client.delete("/transactions/2")
    check_delete = client.get("/transactions/2")

    after_count = len(client.get("/transactions").json())

    assert response.status_code == 200
    assert check_delete.status_code == 404
    assert after_count == before_count - 1


def test_delete_transaction_not_found():
    before_count = len(client.get("/transactions").json())

    response = client.delete("/transactions/999")

    after_count = len(client.get("/transactions").json())

    assert response.status_code == 404
    assert response.json()["detail"] == "Transaction not found"
    assert after_count == before_count


def test_create_transaction_after_delete():
    before_count = len(client.get("/transactions").json())

    response = client.delete("/transactions/2")

    responses_after_deleting = client.post(
        "/transactions",
        json={
            "amount": 67,
            "category": "food",
            "description": "brunch",
            "type": "expense",
            "transaction_date": "2024-03-16"
        }
    )

    current_transactions = client.get("/transactions").json()

    ids = []

    for transaction in current_transactions:
        ids.append(transaction["id"])

    assert response.status_code == 200
    assert len(current_transactions) == before_count
    assert responses_after_deleting.status_code == 201
    assert responses_after_deleting.json()["id"] in ids
    assert len(ids) == len(set(ids))


def test_create_transaction_empty_list():
    current_transactions = client.get("/transactions").json()

    for transaction in current_transactions:
        client.delete(f"/transactions/{transaction['id']}")

    assert len(client.get("/transactions").json()) == 0

    response = client.post(
        "/transactions",
        json={
            "amount": 67,
            "category": "food",
            "description": "sushi",
            "type": "expense",
            "transaction_date": "2024-03-17"
        }
    )

    assert response.status_code == 201
    assert isinstance(response.json()["id"], int)
    assert len(client.get("/transactions").json()) == 1


def test_update_transaction():
    response = client.put(
        "/transactions/1",
        json={
            "amount": 180,
            "category": "shopping",
            "description": "New shoes",
            "type": "expense",
            "transaction_date": "2024-03-18"
        }
    )

    assert response.status_code == 200
    assert response.json()["category"] == "shopping"
    assert response.json()["description"] == "New shoes"
    assert response.json()["id"] == 1
    assert response.json()["type"] == "expense"
    assert response.json()["transaction_date"] == "2024-03-18"
    assert Decimal(str(response.json()["amount"])) == Decimal("180.00")


def test_update_transaction_not_found():
    before_count = len(client.get("/transactions").json())

    response = client.put(
        "/transactions/999",
        json={
            "amount": 55,
            "category": "shopping",
            "description": "shirts",
            "type": "expense",
            "transaction_date": "2024-03-19"
        }
    )

    after_count = len(client.get("/transactions").json())

    assert response.status_code == 404
    assert response.json()["detail"] == "Transaction not found"
    assert after_count == before_count


def test_update_transaction_invalid_amount():
    response = client.put(
        "/transactions/1",
        json={
            "amount": -100,
            "category": "food",
            "description": " Invalid expense",
            "type": "expense",
            "transaction_date": "2024-03-20"
        }
    )

    check_transaction = client.get("/transactions/1")

    assert response.status_code == 422
    assert "detail" in response.json()
    assert check_transaction.status_code == 200
    assert Decimal(str(check_transaction.json()["amount"])) == Decimal("120.00")


def test_get_transactions_by_category():
    response = client.get("/transactions", params={"category": "food"})

    assert response.status_code == 200
    assert [transaction["description"] for transaction in response.json()] == ["Lunch", "Cashback"]


def test_get_transactions_by_transaction_type():
    response = client.get("/transactions", params={"transaction_type": "income"})

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["description"] == "Cashback"


def test_get_transactions_by_year():
    response = client.get("/transactions", params={"year": 2024})

    assert response.status_code == 200
    assert len(response.json()) == 2


def test_get_transactions_by_month():
    response = client.get("/transactions", params={"year": 2024, "month": 1})

    assert response.status_code == 200
    assert [transaction["description"] for transaction in response.json()] == ["Lunch"]


def test_get_transactions_by_combined_filters():
    response = client.get(
        "/transactions",
        params={
            "transaction_type": "expense",
            "category": "food",
            "year": 2024,
            "month": 1
        }
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["description"] == "Lunch"


def test_get_transactions_by_unknown_category():
    response = client.get("/transactions", params={"category": "shopping"})

    assert response.status_code == 200
    assert response.json() == []


def test_get_transactions_summary():
    response = client.get("/transactions/summary")

    assert response.status_code == 200
    summary = response.json()
    assert Decimal(str(summary["total_income"])) == Decimal("50.00")
    assert Decimal(str(summary["total_expenses"])) == Decimal("200.00")
    assert summary["income_count"] == 1
    assert summary["expense_count"] == 2
    assert Decimal(str(summary["income_average"])) == Decimal("50.00")
    assert Decimal(str(summary["expense_average"])) == Decimal("100.00")
    assert Decimal(str(summary["balance"])) == Decimal("-150.00")


def test_get_transactions_summary_by_category():
    response = client.get("/transactions/summary", params={"category": "food"})

    assert response.status_code == 200
    summary = response.json()
    assert Decimal(str(summary["total_income"])) == Decimal("50.00")
    assert Decimal(str(summary["total_expenses"])) == Decimal("120.00")
    assert summary["income_count"] == 1
    assert summary["expense_count"] == 1
    assert Decimal(str(summary["income_average"])) == Decimal("50.00")
    assert Decimal(str(summary["expense_average"])) == Decimal("120.00")
    assert Decimal(str(summary["balance"])) == Decimal("-70.00")


@pytest.mark.parametrize(
    ("transaction_type", "total_income", "total_expenses", "income_count", "expense_count"),
    [
        ("income", Decimal("50.00"), Decimal("0.00"), 1, 0),
        ("expense", Decimal("0.00"), Decimal("200.00"), 0, 2),
    ],
)
def test_get_transactions_summary_by_transaction_type(transaction_type, total_income, total_expenses, income_count, expense_count):
    response = client.get("/transactions/summary", params={"transaction_type": transaction_type})

    assert response.status_code == 200
    summary = response.json()
    assert Decimal(str(summary["total_income"])) == total_income
    assert Decimal(str(summary["total_expenses"])) == total_expenses
    assert summary["income_count"] == income_count
    assert summary["expense_count"] == expense_count


def test_create_transaction_invalid_decimal_places():
    response = client.post(
        "/transactions",
        json={
            "amount": 10.999,
            "category": "food",
            "description": "Invalid precision",
            "type": "expense",
            "transaction_date": "2024-03-21"
        }
    )

    assert response.status_code == 422
    assert "detail" in response.json()

def test_get_monthly_analytics():
    response= client.get("/analytics/monthly",params={"year":2024})
    assert response.status_code == 200
    monthly_data = response.json()
    assert len(monthly_data) == 12 
    assert monthly_data[0]["expenses"] == 120
    assert monthly_data[0]["balance"] == -120
    assert monthly_data[1]["expenses"] == 80
    assert monthly_data[1]["balance"] == -80
    assert monthly_data[2]["income"] == 0
    assert monthly_data[2]["expenses"] == 0
    assert monthly_data[2]["balance"] == 0

def test_get_category_analytics():

    create_response = client.post(
        "/transactions",
        json={
            "amount": 80,
            "category": "transport",
            "description": "Bus",
            "type": "expense",
            "transaction_date": "2024-01-20"
        }
    )

    assert create_response.status_code == 201

    response = client.get(
        "/analytics/categories",
        params={
            "transaction_type": "expense",
            "year": 2024,
            "month": 1
        }
    )

    assert response.status_code == 200

    categories = response.json()

    assert len(categories) == 2

    categories_by_name = {
        item["category"]: item for item in categories
    }
    assert categories_by_name["food"]["total"] == 120
    assert categories_by_name["food"]["percentage"] == 60.0
    assert categories_by_name["transport"]["total"] == 80
    assert categories_by_name["transport"]["percentage"] == 40.0

def test_get_monthly_analytics():

    response = client.get("/analytics/monthly", params={"year": 2024})

    assert response.status_code == 200

    monthly_data = response.json()

    assert isinstance(monthly_data, list)
    assert len(monthly_data) == 12
    assert monthly_data[0]["income"] == 0
    assert monthly_data[0]["expenses"] == 120
    assert monthly_data[0]["balance"] == -120
    assert monthly_data[1]["income"] == 0
    assert monthly_data[1]["expenses"] == 80
    assert monthly_data[1]["balance"] == -80
    assert monthly_data[2]["income"] == 0
    assert monthly_data[2]["expenses"] == 0
    assert monthly_data[2]["balance"] == 0

def test_get_category_analytics():

    create_response = client.post(
        "/transactions",
        json={
            "amount": 80,
            "category": "transport",
            "description": "Bus",
            "type": "expense",
            "transaction_date": "2024-01-20"
        }
    )

    assert create_response.status_code == 201

    response = client.get(
        "/analytics/categories",
        params={
            "transaction_type": "expense",
            "year": 2024,
            "month": 1
        }
    )

    assert response.status_code == 200

    categories = response.json()

    assert len(categories) == 2

    categories_by_name = {
        item["category"]: item for item in categories
    }

    assert categories_by_name["food"]["total"] == 120
    assert categories_by_name["food"]["percentage"] == 60.0
    assert categories_by_name["transport"]["total"] == 80
    assert categories_by_name["transport"]["percentage"] == 40.0

def test_get_category_analytics_empty():

    response = client.get(
        "/analytics/categories",
        params={
            "transaction_type": "expense",
            "year": 2024,
            "month": 3
        }
    )

    assert response.status_code == 200
    assert response.json() == []

def test_get_category_analytics_income():

    response = client.get(
        "/analytics/categories",
        params={
            "transaction_type": "income",
            "year": 2025,
            "month": 1
        }
    )

    assert response.status_code == 200

    categories = response.json()

    assert len(categories) == 1

    assert categories[0]["category"] == "food"
    assert categories[0]["total"] == 50
    assert categories[0]["percentage"] == 100.0