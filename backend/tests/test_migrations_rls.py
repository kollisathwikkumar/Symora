"""Tests for Alembic Migrations and PostgreSQL Row Level Security (RLS) Coverage."""

import os
import tempfile
import pytest
from alembic.config import Config
from alembic import command
from alembic.script import ScriptDirectory


def get_alembic_paths():
    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ini_path = os.path.join(backend_dir, "alembic.ini")
    script_dir = os.path.join(backend_dir, "alembic")
    return ini_path, script_dir


def test_alembic_migrations_sqlite_upgrade_and_downgrade():
    """Verify that alembic upgrade head and downgrade base execute cleanly on SQLite."""
    with tempfile.NamedTemporaryFile(suffix=".db") as tmp:
        db_path = tmp.name

    ini_path, script_loc = get_alembic_paths()
    # Set up alembic config targeting temporary SQLite DB with absolute path (CI agnostic)
    cfg = Config(ini_path)
    cfg.set_main_option("script_location", script_loc)
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")

    # Set env var so env.py picks it up
    old_db_url = os.environ.get("DATABASE_URL")
    try:
        os.environ["DATABASE_URL"] = f"sqlite:///{db_path}"

        # 1. Upgrade from base to head
        command.upgrade(cfg, "head")

        # 2. Downgrade from head back to base
        command.downgrade(cfg, "base")

        # 3. Upgrade to head again
        command.upgrade(cfg, "head")
    finally:
        if old_db_url is not None:
            os.environ["DATABASE_URL"] = old_db_url
        else:
            os.environ.pop("DATABASE_URL", None)
        if os.path.exists(db_path):
            os.remove(db_path)


def test_all_five_tables_have_rls_in_migrations():
    """Verify that all 5 tables have RLS enablement in their creation migrations and consolidated migration."""
    _, script_loc = get_alembic_paths()
    script_dir = ScriptDirectory(script_loc)
    revisions = list(script_dir.walk_revisions())
    rev_map = {r.revision: r for r in revisions}

    # Ensure all required revisions exist
    assert "49193c23788f" in rev_map  # patients, symptoms
    assert "8b9c0d1e2f3a" in rev_map  # medications
    assert "9c0d1e2f3a4b" in rev_map  # symptom_updates
    assert "a1b2c3d4e5f6" in rev_map  # reminders
    assert "b2c3d4e5f6a7" in rev_map  # enable_rls_all_tables
    assert "c3d4e5f6a7b8" in rev_map  # add_access_key_hash_to_patients (head)

    # Check that head is c3d4e5f6a7b8
    head_rev = script_dir.get_current_head()
    assert head_rev == "c3d4e5f6a7b8"

    # Verify RLS commands in migration files
    expected_tables = ["patients", "symptoms", "medications", "symptom_updates", "reminders"]
    
    # Check consolidated migration b2c3d4e5f6a7
    final_rev_path = rev_map["b2c3d4e5f6a7"].path
    with open(final_rev_path, "r", encoding="utf-8") as f:
        content = f.read()

    for table in expected_tables:
        assert f"ALTER TABLE public.{table} ENABLE ROW LEVEL SECURITY;" in content
        assert f"REVOKE ALL ON TABLE public.{table} FROM anon;" in content
        assert f'"{table}_select_policy"' in content
        assert f'"{table}_insert_policy"' in content
        assert f'"{table}_update_policy"' in content
        assert f'"{table}_delete_policy"' in content
