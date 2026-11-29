"""create symptom_updates table

Revision ID: 9c0d1e2f3a4b
Revises: 8b9c0d1e2f3a
Create Date: 2026-11-29 08:44:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9c0d1e2f3a4b'
down_revision: Union[str, Sequence[str], None] = '8b9c0d1e2f3a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'symptom_updates',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('symptom_id', sa.Uuid(), nullable=False),
        sa.Column('health_state', sa.String(length=50), nullable=False, server_default='stable'),
        sa.Column('severity', sa.Integer(), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('medication_name', sa.String(length=255), nullable=True),
        sa.Column('medication_dosage', sa.String(length=100), nullable=True),
        sa.Column('timestamp', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint('severity >= 1 AND severity <= 10', name='check_update_severity_range'),
        sa.ForeignKeyConstraint(['symptom_id'], ['symptoms.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_symptom_updates_symptom_id', 'symptom_updates', ['symptom_id'], unique=False)
    op.create_index('idx_symptom_updates_timestamp', 'symptom_updates', ['timestamp'], unique=False)

    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("ALTER TABLE public.symptom_updates ENABLE ROW LEVEL SECURITY;")


def downgrade() -> None:
    op.drop_index('idx_symptom_updates_timestamp', table_name='symptom_updates')
    op.drop_index('idx_symptom_updates_symptom_id', table_name='symptom_updates')
    op.drop_table('symptom_updates')
