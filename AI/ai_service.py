import os
import json
import logging
from dotenv import load_dotenv
from openai import OpenAI
from sqlalchemy.orm import Session
from database import engine
from services.expense_service import get_transaction_summary, get_all_transactions
from services.conversation_service import (load_chat_history, save_chat_message)
from AI.tool_definitions import TOOLS
from AI.tool_validation import validate_transaction_args
from datetime import datetime, timezone
from services.ai_usage_service import reserve_tokens, settle_tokens

logger = logging.getLogger(__name__)

load_dotenv()

MAX_MODEL_CALLS = 4
MAX_OUTPUT_TOKENS = 1000
TOKEN_SAFETY_MARGIN = 500

client = OpenAI(
    api_key=os.environ["NEBIUS_API_KEY"],
    base_url="https://api.tokenfactory.nebius.com/v1/",
    max_retries=0
)


class AIEmptyResponseError(ValueError):
    pass


def execute_tool(call, trace: dict | None = None) -> dict | list:

    if call.function.name == "get_transaction_summary":

        # Convert JSON to Python dictionary
        try:
            params = json.loads(call.function.arguments)
        except json.JSONDecodeError:
            raise ValueError("AI returned invalid tool arguments")

        if trace is not None:
            trace["tool_calls"].append({
                "name": call.function.name,
                "arguments": params
            })

        #sending params to validating
        validated_args = validate_transaction_args(params)

        # Execute the actual function
        with Session(engine) as session:
            result = get_transaction_summary(
                session,
                transaction_type=validated_args["transaction_type"],
                category=validated_args["category"],
                year=validated_args["year"],
                month=validated_args["month"]
            )

        if validated_args["transaction_type"] == "income":
            return {
                "total_income": result["total_income"],
                "income_count": result["income_count"],
                "income_average": result["income_average"]
            }

        elif validated_args["transaction_type"] == "expense":
            return {
                "total_expenses": result["total_expenses"],
                "expense_count": result["expense_count"],
                "expense_average": result["expense_average"]
            }

        return result

    elif call.function.name == "get_transactions":

        try:
            params = json.loads(call.function.arguments)
        except json.JSONDecodeError:
            raise ValueError("AI returned invalid tool arguments")

        if trace is not None:
            trace["tool_calls"].append({
                "name": call.function.name,
                "arguments": params
            })

        if params == {"": {}}:
            params = {}

        validated_args = validate_transaction_args(params)

        with Session(engine) as session:
            transactions = get_all_transactions(
                session,
                transaction_type=validated_args["transaction_type"],
                category=validated_args["category"],
                year=validated_args["year"],
                month=validated_args["month"]
            )

            transactions_data = []

            for transaction in transactions:
                transaction_dict = {
                    "id": transaction.id,
                    "amount": str(transaction.amount),
                    "category": transaction.category,
                    "description": transaction.description,
                    "type": transaction.type.value,
                    "transaction_date": str(transaction.transaction_date)
                }

                transactions_data.append(transaction_dict)

        return transactions_data

    else:
        raise ValueError(f"Unknown tool: {call.function.name}")

def estimate_reserved_tokens(messages: list) -> int:

    payload = json.dumps(
        {
            "messages": messages,
            "tools": TOOLS,
            "tool_choice": "auto"
        },
        ensure_ascii=False,
        default=lambda obj: obj.model_dump(mode="json", exclude_none=True)
    )

    estimated_input_tokens = len(payload.encode("utf-8"))

    return estimated_input_tokens + MAX_OUTPUT_TOKENS + TOKEN_SAFETY_MARGIN

def call_model_with_budget(messages: list, scope_key: str | None):

    model = os.environ["NEBIUS_MODEL"]
    usage_date = datetime.now(timezone.utc).date()
    reserved_tokens = 0

    if scope_key is not None:
        reserved_tokens = estimate_reserved_tokens(messages)

        with Session(engine) as session:
            reserve_tokens(
                session=session,
                usage_date=usage_date,
                scope_key=scope_key,
                tokens=reserved_tokens
            )

    actual_tokens = reserved_tokens

    try:
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            tools=TOOLS,
            tool_choice="auto",
            max_tokens=MAX_OUTPUT_TOKENS
        )

        if scope_key is not None and response.usage is not None:
            actual_tokens = response.usage.total_tokens

        return response

    finally:
        if scope_key is not None:
            with Session(engine) as session:
                settle_tokens(
                    session=session,
                    usage_date=usage_date,
                    scope_key=scope_key,
                    reserved_tokens=reserved_tokens,
                    actual_tokens=actual_tokens
                )


def ask_ai(user_message: str, conversation_id: int | None, trace: dict | None = None, save_history: bool = True, scope_key: str | None = None) -> str: #save history= False : for evaluation
    logger.info("AI request started")

    with Session(engine) as session:
        history = load_chat_history(session, conversation_id)

    messages = [
        {
            "role": "system",
            "content":
                "You are CostManager AI, a personal financial management assistant "
                "that helps users manage their budget, income, expenses, transactions, and balance. "
                "Only answer questions related to personal financial management and the application's financial features. "
                "Do not answer questions unrelated to your financial role. "
                "If a request is outside your scope, politely explain your limitations and redirect the user to financial topics. "
                "Do not call financial tools for out-of-scope requests. "
                "Use the available tools only when necessary. "
                "Always use the appropriate tools when answering questions about the user's personal financial data. "
                "Use get_transaction_summary for totals, averages, transaction counts, and balance. "
                "Use get_transactions only when the user requests individual transaction details or lists. "
                "Never calculate financial totals, averages, or balances yourself. "
                "Use the exact calculated values returned by the summary tool. "
                "When the user requests only transaction details, return only the relevant transactions. "
                "Do not include unrequested financial totals, averages, or balances. "
                "If the user explicitly requests both transaction details and a financial summary, use both appropriate tools. "
                "Balance means total income minus total expenses within the requested period. "
                "When asked for balance, do not filter by transaction type. "
                "For monthly questions, provide both year and month to the tool. "
                "For yearly questions, provide the year without a month. "
                "Do not interpret monthly balance as cumulative balance unless explicitly requested. "
                "Income and expense averages represent the average amount per transaction, not per month. "
                "Do not ask for clarification when the requested period is clear. "
                "Your tools provide read-only access to financial data. "
                "Do not claim that you can create, update, or delete transactions, set reminders, or forecast budgets. "
                "Never invent financial data, amounts, or unsupported facts. "
                "If insufficient information is available, state it clearly. "
                "Always respond in the same language as the user's latest message. "
                "This applies to all responses, including refusals, limitations, and clarification questions. "
                "If the user writes in Hebrew, respond in Hebrew. "
                "If the user writes in English, respond in English. "
                "Display monetary amounts in Israeli shekels (ILS). "
                "Use accurate financial terminology and natural language. "
                "Refer to transaction IDs as transaction identifiers, never as personal identification numbers. "
                "When responding in Hebrew, use standard Hebrew month names and the term 'מזהה עסקה' for transaction IDs. "
                "Address the user directly in the singular form. "
                "Keep responses short, clear, and direct unless the user requests more detail."
        }
    ]

    messages.extend(history) #adding each message to the list

    messages.append({ #new user message
        "role": "user",
        "content": user_message
    })


    if trace is not None:
        trace["tool_calls"] = []

    answer = None

    for iteration in range(1, MAX_MODEL_CALLS + 1):

        logger.info("Agent iteration: %s/%s", iteration, MAX_MODEL_CALLS)

        # API call
        response = call_model_with_budget(
            messages=messages,
            scope_key=scope_key
        )

        message = response.choices[0].message

        if response.usage is not None:
            logger.info(
                "Iteration %s - Prompt tokens: %s, Completion tokens: %s, Total tokens: %s",
                iteration,
                response.usage.prompt_tokens,
                response.usage.completion_tokens,
                response.usage.total_tokens
            )

        logger.info(
            "Iteration %s - Finish reason: %s, Tool calls count: %s",
            iteration,
            response.choices[0].finish_reason,
            len(message.tool_calls or [])
        )

        if not message.tool_calls:
            logger.info("No tool selected")
            answer = message.content
            break

        if iteration == MAX_MODEL_CALLS:
            logger.error("Maximum model calls reached")
            raise AIEmptyResponseError("Maximum model calls reached")

        # Save the assistant's tool call request
        messages.append(message)

        for call in message.tool_calls:

            logger.info("Tool selected: %s", call.function.name)

            result = execute_tool(call, trace)

            # Add tool result to conversation history
            messages.append({
                "role": "tool",
                "tool_call_id": call.id,
                "content": json.dumps(
                    result,
                    default=str,
                    ensure_ascii=False
                )
            })

            logger.info("Tool executed successfully: %s", call.function.name)


    if answer is None or not answer.strip():
        raise AIEmptyResponseError("AI returned an empty response")

    if save_history == True:
        with Session(engine) as session:
            try:
                save_chat_message(session, conversation_id, role="user", content=user_message)

                save_chat_message(session, conversation_id, role="assistant", content=answer)

                session.commit()

            except Exception:
                session.rollback() #if ther's an error - do not commit the changes
                raise

    logger.info("AI request completed successfully")

    return answer
