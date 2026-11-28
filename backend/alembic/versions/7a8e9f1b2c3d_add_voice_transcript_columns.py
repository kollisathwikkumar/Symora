"""add voice transcript and detected language columns to symptoms

Revision ID: 7a8e9f1b2c3d
Revises: 49193c23788f
Create Date: 2026-11-28 22:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7a8e9f1b2c3d'
down_revision: Union[str, Sequence[str], None] = '49193c23788f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('symptoms', sa.Column('original_transcript', sa.Text(), nullable=True))
    op.add_column('symptoms', sa.Column('detected_language', sa.String(length=32), nullable=True, server_default='en'))


def downgrade() -> None:
    op.drop_column('symptoms', 'detected_language')
    op.drop_column('symptoms', 'original_transcript')
