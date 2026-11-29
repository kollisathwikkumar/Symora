"""enable row level security and policies across all tables

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-11-29 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b2c3d4e5f6a7'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema - Enable RLS, revoke anon access, and define security policies."""
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return

    # 1. Enable Row Level Security (RLS) on all 5 tables (idempotent in PostgreSQL)
    op.execute("ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;")
    op.execute("ALTER TABLE public.symptoms ENABLE ROW LEVEL SECURITY;")
    op.execute("ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;")
    op.execute("ALTER TABLE public.symptom_updates ENABLE ROW LEVEL SECURITY;")
    op.execute("ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;")

    # 2. Revoke public anon role access on all tables if role exists
    op.execute("""
    DO $$
    BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
            REVOKE ALL ON TABLE public.patients FROM anon;
            REVOKE ALL ON TABLE public.symptoms FROM anon;
            REVOKE ALL ON TABLE public.medications FROM anon;
            REVOKE ALL ON TABLE public.symptom_updates FROM anon;
            REVOKE ALL ON TABLE public.reminders FROM anon;
        END IF;
    END $$;
    """)

    # 3. Define non-overlapping, idempotent RLS policies for Supabase / PostgreSQL
    op.execute("""
    DO $$
    BEGIN
        IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth')
           AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN

            -- =========================================================================
            -- PATIENTS POLICIES
            -- =========================================================================
            DROP POLICY IF EXISTS "patients_select_policy" ON public.patients;
            CREATE POLICY "patients_select_policy" ON public.patients
                FOR SELECT TO authenticated
                USING (id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "patients_insert_policy" ON public.patients;
            CREATE POLICY "patients_insert_policy" ON public.patients
                FOR INSERT TO authenticated
                WITH CHECK ((SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "patients_update_policy" ON public.patients;
            CREATE POLICY "patients_update_policy" ON public.patients
                FOR UPDATE TO authenticated
                USING (id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))
                WITH CHECK (id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "patients_delete_policy" ON public.patients;
            CREATE POLICY "patients_delete_policy" ON public.patients
                FOR DELETE TO authenticated
                USING ((SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            -- Drop legacy human-named policies if previously applied
            DROP POLICY IF EXISTS "Patients isolated select" ON public.patients;
            DROP POLICY IF EXISTS "Clinicians full access" ON public.patients;

            -- =========================================================================
            -- SYMPTOMS POLICIES
            -- =========================================================================
            DROP POLICY IF EXISTS "symptoms_select_policy" ON public.symptoms;
            CREATE POLICY "symptoms_select_policy" ON public.symptoms
                FOR SELECT TO authenticated
                USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "symptoms_insert_policy" ON public.symptoms;
            CREATE POLICY "symptoms_insert_policy" ON public.symptoms
                FOR INSERT TO authenticated
                WITH CHECK (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "symptoms_update_policy" ON public.symptoms;
            CREATE POLICY "symptoms_update_policy" ON public.symptoms
                FOR UPDATE TO authenticated
                USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))
                WITH CHECK (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "symptoms_delete_policy" ON public.symptoms;
            CREATE POLICY "symptoms_delete_policy" ON public.symptoms
                FOR DELETE TO authenticated
                USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "Symptoms isolated select" ON public.symptoms;
            DROP POLICY IF EXISTS "Symptoms authenticated insert" ON public.symptoms;

            -- =========================================================================
            -- MEDICATIONS POLICIES
            -- =========================================================================
            DROP POLICY IF EXISTS "medications_select_policy" ON public.medications;
            CREATE POLICY "medications_select_policy" ON public.medications
                FOR SELECT TO authenticated
                USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

            DROP POLICY IF EXISTS "medications_insert_policy" ON public.medications;
            CREATE POLICY "medications_insert_policy" ON public.medications
                FOR INSERT TO authenticated
                WITH CHECK (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

            DROP POLICY IF EXISTS "medications_update_policy" ON public.medications;
            CREATE POLICY "medications_update_policy" ON public.medications
                FOR UPDATE TO authenticated
                USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))))
                WITH CHECK (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

            DROP POLICY IF EXISTS "medications_delete_policy" ON public.medications;
            CREATE POLICY "medications_delete_policy" ON public.medications
                FOR DELETE TO authenticated
                USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = medications.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

            -- =========================================================================
            -- SYMPTOM UPDATES POLICIES
            -- =========================================================================
            DROP POLICY IF EXISTS "symptom_updates_select_policy" ON public.symptom_updates;
            CREATE POLICY "symptom_updates_select_policy" ON public.symptom_updates
                FOR SELECT TO authenticated
                USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

            DROP POLICY IF EXISTS "symptom_updates_insert_policy" ON public.symptom_updates;
            CREATE POLICY "symptom_updates_insert_policy" ON public.symptom_updates
                FOR INSERT TO authenticated
                WITH CHECK (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

            DROP POLICY IF EXISTS "symptom_updates_update_policy" ON public.symptom_updates;
            CREATE POLICY "symptom_updates_update_policy" ON public.symptom_updates
                FOR UPDATE TO authenticated
                USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))))
                WITH CHECK (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

            DROP POLICY IF EXISTS "symptom_updates_delete_policy" ON public.symptom_updates;
            CREATE POLICY "symptom_updates_delete_policy" ON public.symptom_updates
                FOR DELETE TO authenticated
                USING (EXISTS (SELECT 1 FROM public.symptoms s WHERE s.id = symptom_updates.symptom_id AND (s.patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))));

            -- =========================================================================
            -- REMINDERS POLICIES
            -- =========================================================================
            DROP POLICY IF EXISTS "reminders_select_policy" ON public.reminders;
            CREATE POLICY "reminders_select_policy" ON public.reminders
                FOR SELECT TO authenticated
                USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "reminders_insert_policy" ON public.reminders;
            CREATE POLICY "reminders_insert_policy" ON public.reminders
                FOR INSERT TO authenticated
                WITH CHECK (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "reminders_update_policy" ON public.reminders;
            CREATE POLICY "reminders_update_policy" ON public.reminders
                FOR UPDATE TO authenticated
                USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'))
                WITH CHECK (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

            DROP POLICY IF EXISTS "reminders_delete_policy" ON public.reminders;
            CREATE POLICY "reminders_delete_policy" ON public.reminders
                FOR DELETE TO authenticated
                USING (patient_id = (SELECT auth.uid()) OR (SELECT auth.jwt()->>'role') IN ('clinician', 'admin', 'service_role'));

        END IF;
    END $$;
    """)


def downgrade() -> None:
    """Downgrade schema - Revert policies, RLS activation on later tables, and restore anon access."""
    bind = op.get_bind()
    if bind.dialect.name != "postgresql":
        return

    # 1. Drop all policies created by this migration
    op.execute("""
    DROP POLICY IF EXISTS "patients_select_policy" ON public.patients;
    DROP POLICY IF EXISTS "patients_insert_policy" ON public.patients;
    DROP POLICY IF EXISTS "patients_update_policy" ON public.patients;
    DROP POLICY IF EXISTS "patients_delete_policy" ON public.patients;

    DROP POLICY IF EXISTS "symptoms_select_policy" ON public.symptoms;
    DROP POLICY IF EXISTS "symptoms_insert_policy" ON public.symptoms;
    DROP POLICY IF EXISTS "symptoms_update_policy" ON public.symptoms;
    DROP POLICY IF EXISTS "symptoms_delete_policy" ON public.symptoms;

    DROP POLICY IF EXISTS "medications_select_policy" ON public.medications;
    DROP POLICY IF EXISTS "medications_insert_policy" ON public.medications;
    DROP POLICY IF EXISTS "medications_update_policy" ON public.medications;
    DROP POLICY IF EXISTS "medications_delete_policy" ON public.medications;

    DROP POLICY IF EXISTS "symptom_updates_select_policy" ON public.symptom_updates;
    DROP POLICY IF EXISTS "symptom_updates_insert_policy" ON public.symptom_updates;
    DROP POLICY IF EXISTS "symptom_updates_update_policy" ON public.symptom_updates;
    DROP POLICY IF EXISTS "symptom_updates_delete_policy" ON public.symptom_updates;

    DROP POLICY IF EXISTS "reminders_select_policy" ON public.reminders;
    DROP POLICY IF EXISTS "reminders_insert_policy" ON public.reminders;
    DROP POLICY IF EXISTS "reminders_update_policy" ON public.reminders;
    DROP POLICY IF EXISTS "reminders_delete_policy" ON public.reminders;
    """)

    # 2. Disable RLS on tables added after initial migration
    # Note: patients and symptoms keep RLS active as established in 49193c23788f
    op.execute("ALTER TABLE public.medications DISABLE ROW LEVEL SECURITY;")
    op.execute("ALTER TABLE public.symptom_updates DISABLE ROW LEVEL SECURITY;")
    op.execute("ALTER TABLE public.reminders DISABLE ROW LEVEL SECURITY;")

    # 3. Restore default PostgREST access for anon on later tables if role exists
    op.execute("""
    DO $$
    BEGIN
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
            GRANT ALL ON TABLE public.medications TO anon;
            GRANT ALL ON TABLE public.symptom_updates TO anon;
            GRANT ALL ON TABLE public.reminders TO anon;
        END IF;
    END $$;
    """)
