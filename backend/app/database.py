import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

def normalize_database_url(url: str) -> str:
    """
    Ensure the DATABASE_URL has a compatible dialect/driver prefix.
    - If placeholders like [YOUR-PASSWORD] are present, fall back to SQLite.
    - Replaces legacy postgres:// with postgresql://
    - If postgresql:// is provided without an explicit driver prefix, checks for psycopg (v3).
      If psycopg is not available but psycopg2 is installed, automatically maps to
      postgresql+psycopg2:// to avoid ModuleNotFoundError: No module named 'psycopg'.
    """
    if "[YOUR-PASSWORD]" in url or "[YOUR-PROJECT" in url:
        return "sqlite:///./symora.db"

    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)

    if url.startswith("postgresql://"):
        try:
            import psycopg  # noqa: F401
        except ImportError:
            try:
                import psycopg2  # noqa: F401
                url = url.replace("postgresql://", "postgresql+psycopg2://", 1)
            except ImportError:
                pass

    return url


DATABASE_URL = normalize_database_url(settings.DATABASE_URL)

connect_args = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    engine = create_engine(DATABASE_URL, connect_args=connect_args)
else:
    # Production / Supabase PostgreSQL engine configuration
    engine = create_engine(
        DATABASE_URL,
        pool_size=10,
        max_overflow=20,
        pool_pre_ping=True
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
