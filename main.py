from fastapi import FastAPI
from routers.health import router as health_router
from routers.expenses import router as transactions_router
from routers.ai import router as ai_router
from routers.analytics import router as analytics_router
from fastapi.middleware.cors import CORSMiddleware
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s"
)

app = FastAPI()

app.add_middleware( #connecting react to FastAPI 
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "Welcome to CostManager AI"}

app.include_router(health_router)
app.include_router(transactions_router)
app.include_router(ai_router)
app.include_router(analytics_router)