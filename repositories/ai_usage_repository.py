from datetime import date
from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.dialects.postgresql import insert
from models import AIUsageDB


def get_or_create_usage_for_update(session: Session, usage_date: date, scope_key: str) -> AIUsageDB:
    insert_stmt = insert(AIUsageDB).values(
        usage_date=usage_date,
        scope_key=scope_key
    ).on_conflict_do_nothing( #two same records in DB
        index_elements=["usage_date", "scope_key"] #the columns we check if already exists
    )

    session.execute(insert_stmt)

    stmt = select(AIUsageDB).where(
        AIUsageDB.usage_date == usage_date,
        AIUsageDB.scope_key == scope_key
    ).with_for_update() #lock the record until the trunsaction is over 

    usage = session.scalar(stmt)

    if usage is None:
        raise RuntimeError("AI usage record not found")

    return usage