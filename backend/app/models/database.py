"""Database session and engine setup.

For local development and tests, an in-memory SQLite database is used when the
environment variable ``DATABASE_URL`` is not set. In production a PostgreSQL
connection string should be supplied via ``DATABASE_URL``.
"""

from __future__ import annotations

import os
from contextlib import contextmanager
from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker


def _create_engine() -> Engine:
    database_url = os.getenv("DATABASE_URL", "sqlite:///./test.db")

    if database_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
    else:
        connect_args = {}

    return create_engine(database_url, connect_args=connect_args, future=True)


engine: Engine = _create_engine()

SessionLocal: sessionmaker[Session] = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    future=True,
)


@contextmanager
def get_session() -> Generator[Session, None, None]:
    """Provide a transactional scope around a series of operations."""

    session: Session = SessionLocal()
    try:
        yield session
        session.commit()
    except BaseException:  # pragma: no cover – re-raise after cleanup
        session.rollback()
        raise
    finally:
        session.close()

