# Contributing to Symora Health

Thank you for contributing to Symora. We welcome improvements that uphold our standards for clinical accuracy, patient data privacy, and code hygiene.

---

## Development Workflow

1. **Fork & Branch:** Create a feature or bugfix branch from `main` using descriptive naming (`feat/`, `fix/`, `docs/`, `refactor/`).
2. **Environment Setup:**
   - **Backend:**
     ```bash
     cd backend
     python3 -m venv .venv
     source .venv/bin/activate
     pip install -r requirements.txt
     alembic upgrade head
     ```
   - **Frontend:**
     ```bash
     cd frontend
     npm ci
     ```
3. **Run Automated Tests:**
   - Backend tests must pass 100%:
     ```bash
     pytest backend/tests -v
     ```
   - Frontend tests & production build must pass:
     ```bash
     cd frontend && npm test
     npm run build
     ```
4. **Git Hygiene & Commit Standards:**
   - Follow [Conventional Commits](https://www.conventionalcommits.org/):
     - `feat: <description>` for new capabilities
     - `fix: <description>` for bug/security fixes
     - `test: <description>` for test additions
     - `docs: <description>` for documentation updates
     - `refactor: <description>` for non-behavioral changes
   - Avoid committing temporary files (`.DS_Store`, `*.db`, caches, logs).

---

## Security Guidelines

- **Tenant Isolation:** All endpoints accessing patient records must invoke `verify_patient_access(patient_id, current_user)`.
- **Database Migrations:** All new tables in `backend/alembic/versions/` must include dialect-gated Row Level Security (RLS) activation.
- **Audio Validation:** Audio endpoints must validate container magic bytes and respect duration limits.
