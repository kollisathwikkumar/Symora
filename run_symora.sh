#!/usr/bin/env bash
# Symora Development Runner

set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"

echo "========================================================"
echo " Starting Symora Digital Health Platform"
echo " Product: Symora"
echo " Speech Model: SraVaani-0.5-live"
echo "========================================================"

# Trap to kill child processes on exit
cleanup() {
    echo ""
    echo "Shutting down Symora servers..."
    kill 0
}
trap cleanup EXIT

# 1. Start Backend
echo "Starting FastAPI Backend on http://localhost:8000..."
cd "$DIR/backend"
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &

# 2. Start Frontend
echo "Starting Vite Frontend on http://localhost:5173..."
cd "$DIR/frontend"
npm run dev &

# Wait for all background jobs
wait
