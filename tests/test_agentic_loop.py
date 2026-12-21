import pytest
from types import SimpleNamespace
from unittest.mock import Mock, MagicMock
from AI import ai_service


def create_mock_response(content=None, tool_calls=None):
    return SimpleNamespace(
        choices=[
            SimpleNamespace(
                message=SimpleNamespace(
                    content=content,
                    tool_calls=tool_calls
                ),
                finish_reason="tool_calls" if tool_calls else "stop"
            )
        ],
        usage=None
    )


def create_mock_tool(name, call_id):
    return SimpleNamespace(
        id=call_id,
        function=SimpleNamespace(
            name=name,
            arguments="{}"
        )
    )


def test_multiple_tools_same_iteration(monkeypatch):

    tool_1 = create_mock_tool("get_transactions", "call_1")
    tool_2 = create_mock_tool("get_transaction_summary", "call_2")

    first_response = create_mock_response(
        tool_calls=[tool_1, tool_2]
    )

    final_response = create_mock_response(
        content="Financial summary completed",
        tool_calls=[]
    )

    mock_create = Mock(
        side_effect=[first_response, final_response]
    )

    mock_execute_tool = Mock(
        side_effect=[
            [],
            {"total_income": 14500}
        ]
    )

    monkeypatch.setenv("NEBIUS_MODEL", "mock-model")
    monkeypatch.setattr(ai_service, "Session", MagicMock())
    monkeypatch.setattr(ai_service, "load_chat_history", Mock(return_value=[]))
    monkeypatch.setattr(ai_service, "execute_tool", mock_execute_tool)
    monkeypatch.setattr(ai_service.client.chat.completions, "create", mock_create)

    answer = ai_service.ask_ai(
        user_message="Show my income transactions and summary",
        conversation_id=None,
        save_history=False
    )

    assert answer == "Financial summary completed"
    assert mock_create.call_count == 2
    assert mock_execute_tool.call_count == 2

    assert mock_execute_tool.call_args_list[0].args[0] == tool_1
    assert mock_execute_tool.call_args_list[1].args[0] == tool_2

    messages = mock_create.call_args.kwargs["messages"]
    tool_messages = [message for message in messages if isinstance(message, dict) and message.get("role") == "tool"]

    assert len(tool_messages) == 2
    assert tool_messages[0]["tool_call_id"] == "call_1"
    assert tool_messages[1]["tool_call_id"] == "call_2"


def test_max_model_calls(monkeypatch):

    responses = [
        create_mock_response(
            tool_calls=[
                create_mock_tool(
                    "get_transaction_summary",
                    f"call_{iteration}"
                )
            ]
        )
        for iteration in range(1, 5)
    ]

    mock_create = Mock(side_effect=responses)

    mock_execute_tool = Mock(
        return_value={"total_income": 14500}
    )

    monkeypatch.setenv("NEBIUS_MODEL", "mock-model")
    monkeypatch.setattr(ai_service, "MAX_MODEL_CALLS", 4)
    monkeypatch.setattr(ai_service, "Session", MagicMock())
    monkeypatch.setattr(ai_service, "load_chat_history", Mock(return_value=[]))
    monkeypatch.setattr(ai_service, "execute_tool", mock_execute_tool)
    monkeypatch.setattr(ai_service.client.chat.completions, "create", mock_create)

    with pytest.raises(ai_service.AIEmptyResponseError, match="Maximum model calls reached"):

        ai_service.ask_ai(
            user_message="Show my financial summary",
            conversation_id=None,
            save_history=False
        )

    assert mock_create.call_count == 4
    assert mock_execute_tool.call_count == 3
