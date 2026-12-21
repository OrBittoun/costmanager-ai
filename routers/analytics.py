from fastapi import APIRouter, Query
from sqlalchemy.orm import Session
from database import engine
from services.expense_service import get_monthly_analytics,get_category_analytics
from models import TransactionType

router = APIRouter()


@router.get("/analytics/monthly")
def get_monthly_analytics_endpoint(year: int = Query(..., ge=1, le=9998)):

    with Session(engine) as session:
        result = get_monthly_analytics(session, year)

    return result


@router.get("/analytics/categories")
def get_categories_analytics_endpoint(transaction_type:TransactionType, year:int=Query(...,ge=1,le=9998),month:int=Query(...,ge=1,le=12)):
    with Session(engine) as session:
        result= get_category_analytics(session,transaction_type,year,month)
    return result
