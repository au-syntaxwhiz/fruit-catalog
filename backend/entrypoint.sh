#!/bin/sh
set -e

DB_URL="${DATABASE_URL:-postgresql+psycopg2://postgres:postgres@db:5432/fruits}"

echo "Waiting for database: $DB_URL"
/usr/bin/env DB_URL="$DB_URL" /venv/bin/python - <<'PY'
import os, sys, time, urllib.parse
import psycopg2

url = urllib.parse.urlparse(os.environ["DB_URL"])
attempts = 0
while True:
    try:
        psycopg2.connect(
            host=url.hostname,
            port=url.port or 5432,
            user=url.username,
            password=url.password,
            dbname=url.path.lstrip("/"),
        )
        break
    except Exception as exc:
        attempts += 1
        if attempts > 30:
            print(f"Database not ready after {attempts} attempts: {exc}", file=sys.stderr)
            sys.exit(1)
        time.sleep(1)
PY

echo "Running migrations..."
cd /app
/venv/bin/alembic -c backend/alembic.ini upgrade head

echo "Starting uvicorn..."
exec /venv/bin/uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
