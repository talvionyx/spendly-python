from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings


def _database_url(url: str) -> str:
    """Use psycopg 3 explicitly for PostgreSQL URLs."""
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


url = _database_url(settings.database_url)
engine_kwargs: dict = {"pool_pre_ping": True}
if url.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
    if url.endswith(":memory:") or url.endswith("/:memory:"):
        engine_kwargs["poolclass"] = StaticPool

engine = create_engine(url, **engine_kwargs)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
