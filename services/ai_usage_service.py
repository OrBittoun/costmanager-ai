from datetime import date
from sqlalchemy.orm import Session
from repositories.ai_usage_repository import get_or_create_usage_for_update

DAILY_VISITOR_TOKEN_LIMIT = 50_000
DAILY_GLOBAL_TOKEN_LIMIT = 500_000


class TokenBudgetExceededError(Exception):
    pass


def reserve_tokens(session: Session, usage_date: date, scope_key: str, tokens: int) -> None:

    if tokens <= 0:
        raise ValueError("Tokens must be greater than zero")

    if not scope_key.startswith("ip:"):
        raise ValueError("Invalid visitor scope key")

    try:
        # Get and lock both records
        global_usage = get_or_create_usage_for_update(session, usage_date, "global")
        visitor_usage = get_or_create_usage_for_update(session, usage_date, scope_key)

        # Calculate available tokens
        visitor_available_tokens = DAILY_VISITOR_TOKEN_LIMIT - visitor_usage.used_tokens - visitor_usage.reserved_tokens
        global_available_tokens = DAILY_GLOBAL_TOKEN_LIMIT - global_usage.used_tokens - global_usage.reserved_tokens

        # Check visitor budget
        if tokens > visitor_available_tokens:
            raise TokenBudgetExceededError("Daily visitor token limit exceeded")

        # Check global budget
        if tokens > global_available_tokens:
            raise TokenBudgetExceededError("Daily global token limit exceeded")

        # Reserve tokens
        visitor_usage.reserved_tokens += tokens
        global_usage.reserved_tokens += tokens

        # Save changes and release locks
        session.commit()

    except Exception:
        session.rollback()
        raise

def settle_tokens(session: Session, usage_date: date, scope_key: str, reserved_tokens: int, actual_tokens: int) -> None:

    if reserved_tokens <= 0:
        raise ValueError("Reserved tokens must be greater than zero")

    if actual_tokens < 0:
        raise ValueError("Actual tokens cannot be negative")

    if not scope_key.startswith("ip:"):
        raise ValueError("Invalid visitor scope key")

    try:
        # Get and lock both records
        global_usage = get_or_create_usage_for_update(session, usage_date, "global")
        visitor_usage = get_or_create_usage_for_update(session, usage_date, scope_key)

        # Validate reserved tokens
        if reserved_tokens > visitor_usage.reserved_tokens or reserved_tokens > global_usage.reserved_tokens:
            raise RuntimeError("Insufficient reserved tokens")

        # Release reserved tokens
        visitor_usage.reserved_tokens -= reserved_tokens
        global_usage.reserved_tokens -= reserved_tokens

        # Update actual token usage
        visitor_usage.used_tokens += actual_tokens
        global_usage.used_tokens += actual_tokens

        # Save changes and release locks
        session.commit()

    except Exception:
        session.rollback()
        raise    