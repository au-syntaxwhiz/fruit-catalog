"""create fruits table

Revision ID: 202502271800
Revises:
Create Date: 2025-02-27 18:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "202502271800"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    json_type = postgresql.JSONB if op.get_bind().dialect.name == "postgresql" else sa.JSON

    op.create_table(
        "fruits",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("colors", json_type(), nullable=False),
        sa.Column("in_season", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )
    op.create_index("ix_fruits_id", "fruits", ["id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_fruits_id", table_name="fruits")
    op.drop_table("fruits")
