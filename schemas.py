#Rules of how expense look like *when the user of the app wants to add an expense*

from pydantic import BaseModel, Field
from decimal import Decimal
from models import TransactionType
from datetime import date


class TransactionCreate(BaseModel):
    amount: Decimal = Field(gt=0,max_digits=10,decimal_places=2) #greater than
    category: str = Field(min_length=1) 
    description: str = Field(min_length=1)
    type: TransactionType 
    transaction_date: date 