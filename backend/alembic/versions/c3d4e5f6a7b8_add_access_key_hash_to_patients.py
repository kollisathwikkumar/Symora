"""add access_key_hash column to patients table

Revision ID: c3d4e5f6a7b8
Revises: b2c3d4e5f6a7
Create Date: 2026-11-29 13:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3d4e5f6a7b8'
down_revision: Union[str, Sequence[str], None] = 'b2c3d4e5f6a7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('patients', sa.Column('access_key_hash', sa.String(length=128), nullable=True))
    op.create_index('ix_patients_access_key_hash', 'patients', ['access_key_hash'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_patients_access_key_hash', table_name='patients')
    op.drop_column('patients', 'access_key_hash')
