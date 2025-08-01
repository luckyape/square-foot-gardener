"""Initial schema.

Revision ID: 0001_initial
Revises: 
Create Date: 2023-01-01 00:00:00.000000
"""

from __future__ import annotations

from alembic import op
import sqlalchemy as sa

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:  # noqa: D401
    """Apply the migration."""

    # This migration intentionally delegates to SQLAlchemy metadata create_all
    # to avoid boilerplate. In production, explicit table definitions should be
    # generated via ``alembic revision --autogenerate``.
    from app.models import Base  # local import to avoid circular

    bind = op.get_bind()
    Base.metadata.create_all(bind)


def downgrade() -> None:  # noqa: D401
    """Rollback the migration."""

    from app.models import Base  # local import to avoid circular

    bind = op.get_bind()
    Base.metadata.drop_all(bind)

