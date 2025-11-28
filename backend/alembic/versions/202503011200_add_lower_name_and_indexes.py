"""add lower name and indexes

Revision ID: 202503011200
Revises: 202502271800
Create Date: 2025-03-01 12:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "202503011200"
down_revision: Union[str, None] = "202502271800"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    op.add_column("fruits", sa.Column("name_lower", sa.String(length=100), nullable=True))
    # backfill lower names
    op.execute("UPDATE fruits SET name_lower = LOWER(name)")
    # enforce not null after backfill
    op.alter_column("fruits", "name_lower", nullable=False)

    op.create_index("ix_fruits_name_lower", "fruits", ["name_lower"], unique=False)
    op.create_index("ix_fruits_in_season", "fruits", ["in_season"], unique=False)

    if dialect == "postgresql":
        op.execute("CREATE INDEX IF NOT EXISTS ix_fruits_colors_gin ON fruits USING GIN (colors)")


def downgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "postgresql":
        op.execute("DROP INDEX IF EXISTS ix_fruits_colors_gin")
    op.drop_index("ix_fruits_in_season", table_name="fruits")
    op.drop_index("ix_fruits_name_lower", table_name="fruits")
    op.drop_column("fruits", "name_lower")
