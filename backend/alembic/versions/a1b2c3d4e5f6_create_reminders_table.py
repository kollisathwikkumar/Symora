"""create reminders table

Revision ID: a1b2c3d4e5f6
Revises: 9c0d1e2f3a4b
Create Date: 2026-11-29 09:55:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '9c0d1e2f3a4b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'reminders',
        sa.Column('id', sa.Uuid(), nullable=False),
        sa.Column('patient_id', sa.Uuid(), nullable=False),
        sa.Column('medicine_name', sa.String(length=255), nullable=False),
        sa.Column('dosage', sa.String(length=100), nullable=True),
        sa.Column('reminder_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('frequency', sa.String(length=50), nullable=False, server_default='once'),
        sa.Column('instructions', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['patient_id'], ['patients.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_reminders_patient_id', 'reminders', ['patient_id'], unique=False)
    op.create_index('idx_reminders_reminder_time', 'reminders', ['reminder_time'], unique=False)
    op.create_index('idx_reminders_is_active', 'reminders', ['is_active'], unique=False)

    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;")


def downgrade() -> None:
    op.drop_index('idx_reminders_is_active', table_name='reminders')
    op.drop_index('idx_reminders_reminder_time', table_name='reminders')
    op.drop_index('idx_reminders_patient_id', table_name='reminders')
    op.drop_table('reminders')
