from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from openai import APITimeoutError, RateLimitError
from httpx import Request, Response
from AI.ai_service import AIEmptyResponseError,call_model_with_budget
from main import app
import pytest


client = TestClient(app)


def test_ai_timeout():
    mock_request = Request(
        "POST",
        "https://api.tokenfactory.nebius.com/v1/chat/completions"
    )

    fake_conversation = MagicMock()
    fake_conversation.id = 1

    with patch("routers.ai.generate_scope_key", return_value="ip:test"), \
         patch("routers.ai.Session"), \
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

    with patch("routers.ai.generate_scope_key", return_value="ip:test"), \
         patch("routers.ai.Session"), \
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

    with patch("routers.ai.generate_scope_key", return_value="ip:test"), \
         patch("routers.ai.Session"), \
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

def test_token_settlement_on_timeout():
    mock_request = Request(
        "POST",
        "https://api.tokenfactory.nebius.com/v1/chat/completions"
    )

    with patch("AI.ai_service.Session"), \
         patch("AI.ai_service.estimate_reserved_tokens", return_value=3000), \
         patch("AI.ai_service.reserve_tokens") as mock_reserve, \
         patch("AI.ai_service.settle_tokens") as mock_settle, \
         patch("AI.ai_service.client.chat.completions.create", side_effect=APITimeoutError(request=mock_request)):

        with pytest.raises(APITimeoutError):
            call_model_with_budget(
                messages=[{"role": "user", "content": "שלום"}],
                scope_key="ip:test"
            )

        mock_reserve.assert_called_once()
        mock_settle.assert_called_once()

        assert mock_reserve.call_args.kwargs["tokens"] == 3000
        assert mock_settle.call_args.kwargs["reserved_tokens"] == 3000
        assert mock_settle.call_args.kwargs["actual_tokens"] == 3000

def test_ai_disabled(monkeypatch):
    monkeypatch.setenv("AI_ENABLED", "false")

    with patch("routers.ai.ask_ai") as mock_ask_ai, \
         patch("routers.ai.Session") as mock_session:

        response = client.post(
            "/ai/chat",
            json={"message": "Hello"}
        )

        assert response.status_code == 503
        assert response.json()["detail"] == "AI assistant is currently disabled"

        mock_ask_ai.assert_not_called()
        mock_session.assert_not_called()