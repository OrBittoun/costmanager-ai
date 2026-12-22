# CostManager AI

An AI-powered personal finance dashboard that combines a structured transaction management API, financial analytics, and a conversational assistant grounded in database records through LLM tool calling.

Built as a full-stack portfolio project with a focus on backend engineering, agentic AI, evaluation, and inference cost control.

**Live demo:** [CostManager AI](https://costmanagerai.onrender.com) · **API:** [Swagger UI](https://costmanager-ai.onrender.com/docs)

> **Public demo:** Transaction data is shared between visitors. Conversations are not access-isolated. Do not enter personal or sensitive information. 

## Financial Dashboard

![Financial dashboard showing monthly balance, income and expenses in dark mode](screenshots/dashboard.png)

## Features

- Create, read, update, delete, and filter income and expense transactions.
- Explore monthly income, expenses, net balance, and category breakdowns.
- Switch between years and months; new transaction years appear dynamically.
- Explore an empty financial year (2024) alongside populated synthetic demonstration years (2025 and 2026).
- Select transaction dates using a calendar and display dates in `DD/MM/YYYY` format.
- Ask financial questions in natural language, with read-only tool calling and conversation context.
- Use a responsive dashboard with English and Hebrew, RTL support, and light/dark themes.

## Architecture

```mermaid
flowchart TD
    U[Visitor] --> F[React / Vite / MUI]
    F -->|HTTPS / REST API| R[FastAPI routers]
    R --> S[Business services]
    S --> P[SQLAlchemy repositories]
    P --> D[(PostgreSQL / Neon)]
    R --> A[AI agent]
    A --> B[Token budget service]
    B --> D
    A -->|Model requests| N[Nebius Token Factory]
    A -->|Read-only tools| S
    A -->|Conversation history| D
```

The backend separates HTTP routing, business logic, and persistence. Financial amounts use `Decimal` and PostgreSQL numeric columns rather than floating-point arithmetic. SQLAlchemy handles database access, while Pydantic validates API inputs.

The frontend and backend are deployed as separate services on Render. Neon hosts PostgreSQL, and Nebius Token Factory provides model inference through an OpenAI-compatible API.

## AI assistant

The assistant uses `openai/gpt-oss-120b` via Nebius Token Factory. Rather than relying on the model's internal knowledge for financial figures, the agent can call two read-only tools:

| Tool | Purpose |
| --- | --- |
| `get_transactions` | Retrieve transactions with relevant filters. |
| `get_transaction_summary` | Retrieve aggregated financial results for a requested period, category, or transaction type. |

The agent validates tool arguments, executes requested tools, returns their results to the model, and repeats until a final answer is available or the iteration limit is reached. Conversation history is persisted in PostgreSQL. The assistant supports multiple tool calls and bounded multi-step execution.

### Cost control and reliability

| Control | Configuration |
| --- | --- |
| Daily per-IP token budget | 50,000 tokens |
| Daily global token budget | 500,000 tokens |
| Model calls per user request | Maximum 4 |
| Requested output-token limit | 1,000 per model call |
| User message length | Maximum 1,000 characters |
| Automatic SDK retries | Disabled |
| AI kill switch | `AI_ENABLED=true` or `false` (disabled by default) |

Token usage is tracked per UTC day. The application reserves an estimated token budget before each model call, then reconciles it against reported usage. PostgreSQL row locks protect the reservation and settlement updates. Visitor scope keys are derived from IP addresses using HMAC-SHA256 instead of storing raw IP addresses in the usage table.

The kill switch blocks new chat requests at the backend without disabling transaction management or analytics. The API handles budget exhaustion, provider rate limits, connection failures, timeouts, and empty model responses with appropriate error responses. Structured application logging supports troubleshooting.

These controls reduce inference-cost exposure; they are not a guaranteed monetary spending cap. Failed requests may be charged conservatively against the application budget.

## Screenshots

### AI Financial Assistant

The assistant displays a financial response in Hebrew, including a transaction table and an expense average, in light mode.

![AI financial assistant in light mode with a Hebrew conversation](screenshots/ai-assistant.png)

### Category Analytics

![Expense category breakdown with totals and percentages](screenshots/category-breakdown.png)

### Transaction Management

![Transaction table with filters, income and expense labels, and edit and delete actions](screenshots/transactions.png)

## Technology stack

| Layer | Technologies |
| --- | --- |
| Backend | Python, FastAPI, Pydantic, Uvicorn |
| Database | PostgreSQL, SQLAlchemy, psycopg |
| AI | Nebius Token Factory, OpenAI Python SDK, LLM tool calling |
| Frontend | React, Vite, Material UI, MUI X Charts, Data Grid and Date Pickers |
| Testing | Pytest, unittest.mock, HTTPX, Node.js test runner, ESLint |
| Deployment | Render, Neon, GitHub |

## API overview

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | Health check |
| GET | `/transactions` | List and filter transactions |
| POST | `/transactions` | Create a transaction |
| GET | `/transactions/{transaction_id}` | Retrieve a transaction |
| PUT | `/transactions/{transaction_id}` | Update a transaction |
| DELETE | `/transactions/{transaction_id}` | Delete a transaction |
| GET | `/transactions/summary` | Financial totals and counts |
| GET | `/analytics/monthly?year=2026` | Monthly financial analytics |
| GET | `/analytics/categories?transaction_type=expense&year=2026&month=12` | Category breakdown |
| POST | `/ai/chat` | AI assistant with optional conversation context |

Interactive API documentation is available at `/docs` when the backend is running.

## Project structure

```text
costmanager-ai/
├── AI/                   # Agent, tools, validation, evaluation, visitor identity
├── repositories/         # Database access
├── routers/              # REST API endpoints
├── services/             # Business logic, conversations, token budgets
├── tests/                # Backend automated tests
├── frontend/             # React/Vite dashboard and frontend tests
├── screenshots/          # Dashboard and feature screenshots
├── database.py           # Database engine configuration
├── models.py             # Domain and ORM models
├── schemas.py            # API schemas
├── main.py               # FastAPI application entry point
├── requirements.txt
└── .env.example
```

The database includes four tables: `transactions`, `conversations`, `chat_messages`, and `ai_usage`.

## Local setup

### Prerequisites

- Python 3.13.3 (the project's development version).
- Node.js and npm compatible with the Vite version in `frontend/package.json`.
- A local PostgreSQL database and credentials.
- A Nebius API key for the AI client. Keep all secrets on the server side.

### 1. Clone and install backend dependencies

```powershell
git clone https://github.com/OrBittoun/costmanager-ai.git
cd costmanager-ai
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

These commands use Windows PowerShell. On macOS/Linux, use `.venv/bin/python` and `cp .env.example .env` instead.

### 2. Configure the backend

Edit the root `.env` file with your own credentials. Example values only:

```dotenv
DB_HOST=localhost
DB_PORT=5432
DB_NAME=your_database_name
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_SSLMODE=prefer
DB_CHANNEL_BINDING=prefer
NEBIUS_API_KEY=your_api_key
NEBIUS_MODEL=openai/gpt-oss-120b
IP_HASH_SECRET=your_random_secret
AI_ENABLED=false
FRONTEND_URL=
```

Generate a random secret locally with Python's `secrets` module:

```powershell
.\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_hex(32))"
```

Set `AI_ENABLED=true` only when you intend to allow model requests. The current implementation initializes the AI client at startup, so an API key is still required in the environment when the switch is off. For deployment, configure database SSL and channel binding according to your provider's requirements. Set `FRONTEND_URL` to the exact deployed frontend origin for CORS.

Never commit `.env` or real credentials. Do not put server secrets in Vite environment variables, which are exposed to the browser.

### 3. Initialize the local database

Create an empty PostgreSQL database first, then configure the local `.env` to point to it. For a fresh local database, SQLAlchemy can create the tables from the ORM metadata:

```powershell
.\.venv\Scripts\python.exe -c "from database import engine; from models import Base; Base.metadata.create_all(engine)"
```

This is an initialization command, not a schema migration system. Use a local development database, not the public demo database. The public demonstration data is not required to run the application locally.

### 4. Start the backend

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

API: `http://127.0.0.1:8000` · Swagger: `http://127.0.0.1:8000/docs`

### 5. Start the frontend

In a separate terminal from the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). The frontend defaults to `http://127.0.0.1:8000` for API requests. To use another backend, set `VITE_API_BASE_URL` in the frontend environment before starting Vite or building the application.

## Testing and evaluation

Latest reported successful automated test runs during development:

| Check | Result |
| --- | --- |
| Backend Pytest | 71 passed |
| Frontend Node.js tests | 6 passed |
| Frontend ESLint | Passed |
| Frontend production build | Passed |

Backend tests cover domain validation, API behavior, analytics, tool argument validation, agent execution limits, AI error handling, token settlement on timeout, and the AI kill switch. Frontend unit tests cover dynamic year selection and date formatting and parsing.

Run the backend suite from the repository root:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

Run frontend validation:

```powershell
cd frontend
npm run lint
npm test
npm run build
```

### LLM evaluation

A separate evaluation harness measures tool selection accuracy, tool argument accuracy, and request errors. The latest reported development run on an 11-case dataset achieved 100% tool selection accuracy, 100% argument accuracy, and zero request errors. These are observed results on a limited dataset, not a guarantee of model accuracy. The evaluator is designed for zero- or single-tool expectations rather than arbitrary multi-tool sequences.

To run the evaluation against your configured local test data:

```powershell
.\.venv\Scripts\python.exe -m AI.evaluation_runner
```

**This command makes real model calls and can incur inference costs.** The trusted internal evaluation path does not use the public chat endpoint's kill switch or per-visitor budget.

Cloud functional testing also covered CRUD, analytics, multi-turn chat, token tracking, budget rejection, separation of two visitor networks, and the AI kill switch.

## Demo scope and limitations

- The public demo intentionally uses shared synthetic transaction data and no account system or conversation ownership checks. It is not a private finance application.
- The assistant is read-only with respect to financial transactions, but visitors can edit shared transactions through the dashboard or API.
- LLM answers can be incorrect. Evaluation metrics are limited to the tested scenarios.
- Token reservations are estimates; per-IP limits are not per-person limits, and resistance to spoofed proxy headers and high concurrency has not been fully tested.
- The free-tier hosting configuration can introduce cold-start delays and is subject to provider quotas.

## Author

**Or Bittoun** - B.Sc. in Computer Science

[GitHub](https://github.com/OrBittoun)
