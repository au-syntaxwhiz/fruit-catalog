# SmartRent Fruit Catalog (Full-Stack Challenge)

This project exposes a filterable fruit catalog API (FastAPI + Postgres) and a React frontend with advanced filtering, sorting, pagination, CRUD, and fuzzy search. Data seeds from `fruitList.json` into Postgres on startup.

## What it does
- Backend: FastAPI + SQLAlchemy + Postgres, Alembic migrations, JSONB colors, precomputed lowercase search field, fuzzy search (pg_trgm), simple in-memory cache with ETag/Last-Modified, and rate limiting.
- API: `/fruit` supports filters (`color` supports comma-separated OR, `in_season`, `name` substring), sorting, pagination, fuzzy search (Postgres only). CRUD: `POST/PUT/DELETE /fruit/{id}`.
- Frontend: React (modularized) with filters synced to URL, fuzzy toggle, sort options, chips for active filters, pagination controls, loading skeletons, error/empty states, CRUD form, and cards for fruit.
- Tests: Pytest for API (filters, validation, ETag). Frontend modularized and ready for Vitest/RTL if desired.
- Docker: multi-stage builds for backend (uvicorn) and frontend (nginx), plus Postgres via docker-compose.

## Quick start (Docker)
1. Copy env template: `cp .env.example .env`
2. Build/run stack: `docker-compose up --build -d`
3. Frontend: http://localhost:5173  
   Backend API/docs: http://localhost:8000/docs

## Local dev (hot reload)
- Backend (Postgres): ensure Postgres is running (compose `db`), then:
  ```bash
  source .venv/bin/activate
  alembic -c backend/alembic.ini upgrade head
  uvicorn backend.main:app --reload
  ```
- Frontend:
  ```bash
  cd frontend
  npm install
  npm run dev
  # set VITE_API_URL=http://localhost:8000 if needed
  ```

## API contract (summary)
- GET `/fruit`: filters `color` (comma-separated OR), `in_season` (true/false), `name` (substring), `limit`, `offset`, `sort_by` (name/in_season), `sort_dir`, `fuzzy` (Postgres only). Response: `{ "value": [...] }` or `{ "value": null }`, with `ETag`/`Last-Modified` for caching.
- POST `/fruit`: create fruit `{name, colors, in_season}`.
- PUT `/fruit/{id}`: update.
- DELETE `/fruit/{id}`: delete.
- CORS enabled for frontend.

## Data & seeding
- `fruitList.json` seeds the DB on startup if empty (via startup hook). Schema includes `name_lower` for fast search and indexes on `name_lower`, `in_season`, and JSONB GIN on `colors` (Postgres).

## Testing
- Backend: `pytest backend/tests/test_fruit_api.py` (uses temp SQLite, disables startup seed).
- Postman collection: `SmartRent-Full-Stack-Interview-Challenge.postman_collection.json` for contract checks.

## Notes
- Fuzzy search requires Postgres `pg_trgm` extension (auto-created on startup).
- In-memory cache TTL via `FRUIT_CACHE_TTL` (default 30s); rate limit via `RATE_LIMIT_PER_MIN` (default 120/min per IP).
- Large seed supported (100k+ fruits) with indexes in place.
