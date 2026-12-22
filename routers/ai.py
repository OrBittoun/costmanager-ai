from pydantic import BaseModel,Field
from fastapi import APIRouter, HTTPException,Request
from sqlalchemy.orm import Session
from database import engine
from AI.ai_service import ask_ai, AIEmptyResponseError
from services.conversation_service import start_conversation
from repositories.conversation_repository import get_conversation_by_id
from openai import APITimeoutError, APIConnectionError, RateLimitError, APIStatusError
from AI.visitor_identity import generate_scope_key
from services.ai_usage_service import TokenBudgetExceededError
import logging
import os

logger = logging.getLogger(__name__)

router = APIRouter()


class ChatRequest(BaseModel):
    message: str = Field(min_length=1,max_length=1000)
    conversation_id: int | None = None


@router.post("/ai/chat")
def chat(request: ChatRequest, http_request: Request):

    if os.getenv("AI_ENABLED", "false").strip().lower() != "true":
        raise HTTPException(status_code=503, detail="AI assistant is currently disabled")

    if http_request.client is None:
        raise HTTPException(status_code=503, detail="Client identity unavailable")

    client_ip = http_request.client.host

    try:
        scope_key = generate_scope_key(client_ip=client_ip)

    except (ValueError, KeyError):
        logger.error("Failed to generate visitor scope key")
        raise HTTPException(status_code=503, detail="Client identity unavailable")

    with Session(engine) as session:

        # New conversation
        if request.conversation_id is None:
            conversation = start_conversation(session)

        # Existing conversation
        else:
            conversation = get_conversation_by_id(session, request.conversation_id)

            if conversation is None:
                logger.warning("Conversation not found")
                raise HTTPException(status_code=404, detail="Conversation not found")

        conversation_id = conversation.id

    try:
        answer = ask_ai(user_message=request.message, conversation_id = conversation_id,scope_key=scope_key)

    except APITimeoutError:
        logger.error("AI service timeout")
        raise HTTPException(status_code=504, detail="AI service timeout")

    except APIConnectionError:
        logger.error("AI service unavailable")
        raise HTTPException(status_code=503, detail="AI service unavailable")

    except RateLimitError:
        logger.warning("AI rate limit exceeded")
        raise HTTPException(status_code=429, detail="AI rate limit exceeded")

    except APIStatusError as e:
        logger.error("AI provider error - Status code: %s", e.status_code)
        raise HTTPException(status_code=502, detail="AI provider error")

    except AIEmptyResponseError:
        logger.exception("AI returned an empty response")
        raise HTTPException(status_code=502, detail="AI returned an empty response")

    except TokenBudgetExceededError as e:
        logger.warning("AI token budget exceeded")
        raise HTTPException(status_code=429, detail=str(e))

    if answer is None or not answer.strip():
        logger.error("AI service returned an empty answer")
        raise HTTPException(status_code=502, detail="AI returned an empty response")

    return {
        "answer": answer,
        "conversation_id": conversation_id
    }