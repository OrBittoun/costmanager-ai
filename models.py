#Define what is an Expense - when oblect creats, _post_init will run automaticlly, mapping the tables from POSTGRE  

from dataclasses import dataclass
from decimal import Decimal
from sqlalchemy import Integer, Numeric, Identity, String, Text, DateTime,ForeignKey,Date, Enum as SQLEnum
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from datetime import datetime, timezone , date
from enum import Enum


class TransactionType(str,Enum) : 
    INCOME = "income"
    EXPENSE ="expense"

@dataclass
class Transaction : 
    id : int
    amount: Decimal
    category : str
    description : str
    type : TransactionType
    transaction_date: date

    def __post_init__(self):
        if self.amount <= 0 : 
            raise ValueError ("Amount must be greater than zero")
        if self.category == "" :
            raise ValueError ("category can't be empty")
        if self.description == "" :
            raise ValueError ("description can't be empty")
        if not isinstance(self.type, TransactionType):
            raise ValueError("Invalid transaction type")


class Base(DeclarativeBase):
    pass

class TransactionDB(Base):
    __tablename__= "transactions"

    id: Mapped[int]= mapped_column(Integer,Identity(always=True),primary_key=True)
    amount: Mapped[Decimal]=mapped_column(Numeric(10,2),nullable=False)
    category: Mapped[str]=mapped_column(String(100),nullable=False)
    description: Mapped[str] = mapped_column(Text,nullable=False)
    type: Mapped[TransactionType] = mapped_column(SQLEnum(TransactionType, name="transaction_type", values_callable=lambda enum: [item.value for item in enum]), nullable=False)
    transaction_date: Mapped[date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

class ConversationDB(Base):
    __tablename__="conversations"

    id:Mapped[int]=mapped_column(Integer,Identity(always=True),primary_key=True)
    created_at:Mapped[datetime] = mapped_column(DateTime(timezone=True),default=lambda: datetime.now(timezone.utc),nullable=False)

class ChatMessageDB(Base):
    __tablename__="chat_messages"

    id:Mapped[int]=mapped_column(Integer,Identity(always=True),primary_key=True)
    conversation_id: Mapped[int] = mapped_column(Integer,ForeignKey("conversations.id"),nullable=False)
    role:Mapped[str]=mapped_column(String(20),nullable=False)
    content:Mapped[str]=mapped_column(Text,nullable=False)
    created_at:Mapped[datetime] = mapped_column(DateTime(timezone=True),default=lambda: datetime.now(timezone.utc),nullable=False)

