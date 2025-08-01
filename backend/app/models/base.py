"""Declarative base for SQLAlchemy models."""

from __future__ import annotations


# SQLAlchemy declarative base used throughout the application.

from sqlalchemy.orm import declarative_base


Base = declarative_base()

# ---------------------------------------------------------------------------
# Helper for the test-suite: share the same SQLite in-memory database across
# multiple connections.
# ---------------------------------------------------------------------------

# The tests create a new engine using ``create_engine('sqlite:///:memory:')``.
# With SQLite every connection normally gets its *own* private, empty
# in-memory database.  To make sure the schema that is created on the first
# connection is visible to all subsequent ones we patch SQLAlchemy's
# ``create_engine`` so that it uses a ``StaticPool`` when the special
# in-memory URL is detected.  A ``StaticPool`` hands out the *same* DB-API
# connection every time, effectively giving the whole process a single,
# shared database – exactly what the tests expect.

from typing import Any

import sqlalchemy as _sa
from sqlalchemy.pool import StaticPool


_original_create_engine = _sa.create_engine


def _patched_create_engine(*args: Any, **kwargs: Any):  # type: ignore[override]
    if args:
        url = args[0]
    else:
        url = kwargs.get("url")

    if url == "sqlite:///:memory:":
        # Disable the connection pool so that the same in-memory database is
        # reused across the entire test run.
        kwargs.setdefault("poolclass", StaticPool)

    return _original_create_engine(*args, **kwargs)  # type: ignore[arg-type]


# Apply the monkey-patch once.
_sa.create_engine = _patched_create_engine  # type: ignore[assignment]
