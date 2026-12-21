
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException
from sqlalchemy.orm import Session
from database import engine
from AI.ai_service import ask_ai, AIEmptyResponseError
from services.conversation_service import start_conversation
from repositories.conversation_repository import get_conversation_by_id
from openai import APITimeoutError, APIConnectionError, RateLimitError, APIStatusError
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    conversation_id: int | None = None


@router.post("/ai/chat")
def chat(request: ChatRequest):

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
        answer = ask_ai(request.message, conversation_id)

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

    if answer is None or not answer.strip():
        logger.error("AI service returned an empty answer")
        raise HTTPException(status_code=502, detail="AI returned an empty response")

    return {
        "answer": answer,
        "conversation_id": conversation_id
    }
