import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from collections.abc import Iterator
from sqlalchemy.orm import Session

load_dotenv()

database_url = URL.create(
    drivername="postgresql+psycopg",
    username=os.environ["DB_USER"],
    password=os.environ["DB_PASSWORD"],
    host=os.environ["DB_HOST"],
    port=int(os.environ["DB_PORT"]),
    database=os.environ["DB_NAME"],
    query={
        "sslmode": os.getenv("DB_SSLMODE", "prefer"),
        "channel_binding": os.getenv("DB_CHANNEL_BINDING", "prefer")
    }
)

engine = create_engine(database_url)


