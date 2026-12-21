from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from openai import APITimeoutError,RateLimitError
from httpx import Request,Response
from AI.ai_service import AIEmptyResponseError

from main import app

client = TestClient(app)


def test_ai_timeout():
    mock_request = Request(
        "POST",
        "https://api.tokenfactory.nebius.com/v1/chat/completions"
    )

    fake_conversation = MagicMock()
    fake_conversation.id = 1

    with patch("routers.ai.Session"), \
         patch("routers.ai.start_conversation", return_value=fake_conversation), \
         patch("routers.ai.ask_ai", side_effect=APITimeoutError(request=mock_request)):

        response = client.post(
            "/ai/chat",
            json={
                "message": "שלום",
                "conversation_id": None
            }
        )

    assert response.status_code == 504
    assert response.json()["detail"] == "AI service timeout"

def test_ai_rate_limit():
    mock_request = Request(
        "POST",
        "https://api.tokenfactory.nebius.com/v1/chat/completions"
    )

    mock_response = Response(
        status_code=429,
        request=mock_request
    )

    fake_conversation = MagicMock()
    fake_conversation.id = 1

    with patch("routers.ai.Session"), \
         patch("routers.ai.start_conversation", return_value=fake_conversation), \
         patch(
             "routers.ai.ask_ai",
             side_effect=RateLimitError(
                 "Too many requests",
                 response=mock_response,
                 body=None
             )
         ):

        response = client.post(
            "/ai/chat",
            json={
                "message": "שלום",
                "conversation_id": None
            }
        )

    assert response.status_code == 429
    assert response.json()["detail"] == "AI rate limit exceeded"

def test_ai_empty_response_error():
    fake_conversation = MagicMock()
    fake_conversation.id = 1

    with patch("routers.ai.Session"), \
         patch("routers.ai.start_conversation", return_value=fake_conversation), \
         patch("routers.ai.ask_ai", side_effect=AIEmptyResponseError("AI returned an empty response")):

        response = client.post(
            "/ai/chat",
            json={
                "message": "שלום",
                "conversation_id": None
            }
        )

    assert response.status_code == 502
    assert response.json()["detail"] == "AI returned an empty response"