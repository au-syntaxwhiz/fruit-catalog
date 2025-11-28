from __future__ import annotations

import hashlib
import json
import os
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, validator
from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine, get_session
from .models import Fruit as FruitModel


class FruitBase(BaseModel):
    name: str
    colors: List[str] = Field(default_factory=list)
    in_season: bool

    @validator("name")
    def name_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("name cannot be empty")
        return v.strip()

    @validator("colors")
    def colors_not_empty(cls, v: List[str]) -> List[str]:
        cleaned = [c.strip() for c in v if c.strip()]
        if not cleaned:
            raise ValueError("colors cannot be empty")
        return cleaned


class Fruit(FruitBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


class FruitResponse(BaseModel):
    value: Optional[List[Fruit]]

    model_config = ConfigDict(from_attributes=True)


class FruitCreate(FruitBase):
    pass


class FruitUpdate(BaseModel):
    name: Optional[str] = None
    colors: Optional[List[str]] = None
    in_season: Optional[bool] = None

    @validator("name")
    def name_not_empty(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("name cannot be empty")
        return v.strip() if v else v

    @validator("colors")
    def colors_not_empty(cls, v: Optional[List[str]]) -> Optional[List[str]]:
        if v is not None:
            cleaned = [c.strip() for c in v if c.strip()]
            if not cleaned:
                raise ValueError("colors cannot be empty")
            return cleaned
        return v


app = FastAPI(title="Fruit API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simple in-memory cache for /fruit responses
CACHE_TTL = int(os.getenv("FRUIT_CACHE_TTL", "30"))
CACHE: Dict[Tuple, Dict[str, object]] = {}
LAST_MODIFIED = time.time()
RATE_LIMIT_PER_MIN = int(os.getenv("RATE_LIMIT_PER_MIN", "120"))
RATE_LIMIT_WINDOW = 60  # seconds
RATE_LIMIT_BUCKET: Dict[str, Dict[str, float]] = {}


def load_fruit_data() -> List[FruitCreate]:
    data_path = Path(__file__).resolve().parent.parent / "fruitList.json"
    if not data_path.exists():
        raise HTTPException(status_code=500, detail="Seed data file not found.")

    with data_path.open("r", encoding="utf-8") as handle:
        raw_items = json.load(handle)

    return [FruitCreate(**item) for item in raw_items]


def seed_database(session: Session) -> None:
    existing_count = session.scalar(select(func.count(FruitModel.id))) or 0
    if existing_count > 0:
        return

    seed_items = load_fruit_data()
    for item in seed_items:
        session.add(
            FruitModel(
                name=item.name,
                name_lower=item.name.lower(),
                colors=item.colors,
                in_season=item.in_season,
            )
        )
    session.commit()


def filter_fruit(
    *,
    session: Session,
    color: Optional[str],
    in_season: Optional[bool],
    name: Optional[str],
    limit: int,
    offset: int,
    sort_by: str,
    sort_dir: str,
    fuzzy: bool,
) -> List[Fruit]:
    dialect = session.bind.dialect.name if session.bind else "sqlite"
    is_postgres = dialect == "postgresql"

    stmt = select(FruitModel)

    if in_season is not None:
        stmt = stmt.where(FruitModel.in_season == in_season)

    similarity_expr = None
    if name:
        name_lower = name.lower()
        if fuzzy and is_postgres:
            similarity_expr = func.similarity(func.lower(FruitModel.name), name_lower)
            stmt = stmt.where(similarity_expr > 0.1)
        else:
            stmt = stmt.where(FruitModel.name_lower.like(f"%{name_lower}%"))

    # Sorting
    if sort_by == "name":
        order_col = FruitModel.name_lower
    elif sort_by == "in_season":
        order_col = FruitModel.in_season
    else:  # sort_by == "color"
        if is_postgres:
            order_col = FruitModel.colors[0].astext
        else:
            order_col = func.json_extract(FruitModel.colors, "$[0]")

    if similarity_expr is not None:
        primary_order = similarity_expr.desc()
        secondary_order = order_col.asc() if sort_dir == "asc" else order_col.desc()
        stmt = stmt.order_by(primary_order, secondary_order)
    else:
        stmt = stmt.order_by(order_col.asc() if sort_dir == "asc" else order_col.desc())

    stmt = stmt.offset(offset).limit(limit)

    fruits = list(session.scalars(stmt))

    if color:
        color_list = [c.strip().lower() for c in color.split(",") if c.strip()]
        if color_list:
            fruits = [
                fruit
                for fruit in fruits
                if any((c or "").lower() in color_list for c in fruit.colors or [])
            ]

    return fruits


@app.get("/fruit", response_model=FruitResponse)
def get_fruit(
    request: Request,
    response: Response,
    session: Session = Depends(get_session),
    color: Optional[str] = Query(default=None, description="Filter by color"),
    in_season: Optional[bool] = Query(
        default=None, description="Filter by whether the fruit is in season"
    ),
    name: Optional[str] = Query(
        default=None, description="Case-insensitive substring match on name"
    ),
    limit: int = Query(default=20, ge=1, le=100, description="Max items to return"),
    offset: int = Query(default=0, ge=0, description="Offset for pagination"),
    sort_by: str = Query(
        default="name",
        description="Sort field",
        pattern="^(name|in_season)$",
    ),
    sort_dir: str = Query(
        default="asc", description="Sort direction", pattern="^(asc|desc)$"
    ),
    fuzzy: bool = Query(
        default=False,
        description="Use trigram similarity when searching name (Postgres only)",
    ),
) -> FruitResponse:
    # Simple rate limit per client IP
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    bucket = RATE_LIMIT_BUCKET.get(client_ip, {"start": now, "count": 0})
    if now - bucket["start"] > RATE_LIMIT_WINDOW:
        bucket = {"start": now, "count": 0}
    bucket["count"] += 1
    RATE_LIMIT_BUCKET[client_ip] = bucket
    if bucket["count"] > RATE_LIMIT_PER_MIN:
        raise HTTPException(status_code=429, detail="Rate limit exceeded")

    # Reject fuzzy if not Postgres
    dialect = session.bind.dialect.name if session.bind else "sqlite"
    if fuzzy and dialect != "postgresql":
        raise HTTPException(status_code=400, detail="Fuzzy search requires Postgres.")

    cache_key = (
        color,
        in_season,
        name,
        limit,
        offset,
        sort_by,
        sort_dir,
        fuzzy,
        int(LAST_MODIFIED),
    )

    cached = CACHE.get(cache_key)
    if cached and cached["expires_at"] > time.time():
        etag = cached["etag"]
        if_none_match = request.headers.get("if-none-match")
        response.headers["ETag"] = etag
        response.headers["Last-Modified"] = cached["last_modified"]
        if if_none_match == etag:
            return Response(status_code=304)
        return FruitResponse(value=cached["payload"])

    fruits = filter_fruit(
        session=session,
        color=color,
        in_season=in_season,
        name=name,
        limit=limit,
        offset=offset,
        sort_by=sort_by,
        sort_dir=sort_dir,
        fuzzy=fuzzy,
    )
    if not fruits:
        payload = FruitResponse(value=None)
    else:
        payload = FruitResponse(value=[Fruit.model_validate(fruit) for fruit in fruits])

    serialized = json.dumps(payload.model_dump(), sort_keys=True)
    etag = hashlib.sha256(serialized.encode("utf-8")).hexdigest()
    last_mod_http = time.strftime("%a, %d %b %Y %H:%M:%S GMT", time.gmtime(LAST_MODIFIED))

    CACHE[cache_key] = {
        "expires_at": time.time() + CACHE_TTL,
        "etag": etag,
        "last_modified": last_mod_http,
        "payload": payload.value,
    }

    response.headers["ETag"] = etag
    response.headers["Last-Modified"] = last_mod_http

    return payload


@app.post("/fruit", response_model=Fruit, status_code=201)
def create_fruit(payload: FruitCreate, session: Session = Depends(get_session)) -> Fruit:
    fruit = FruitModel(
        name=payload.name,
        name_lower=payload.name.lower(),
        colors=payload.colors,
        in_season=payload.in_season,
    )
    session.add(fruit)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(status_code=400, detail="Fruit name must be unique.")
    session.refresh(fruit)
    global LAST_MODIFIED
    LAST_MODIFIED = time.time()
    CACHE.clear()
    return Fruit.model_validate(fruit)


@app.put("/fruit/{fruit_id}", response_model=Fruit)
def update_fruit(
    fruit_id: int, payload: FruitUpdate, session: Session = Depends(get_session)
) -> Fruit:
    fruit = session.get(FruitModel, fruit_id)
    if not fruit:
        raise HTTPException(status_code=404, detail="Fruit not found.")

    if payload.name is not None:
        fruit.name = payload.name
        fruit.name_lower = payload.name.lower()
    if payload.colors is not None:
        fruit.colors = payload.colors
    if payload.in_season is not None:
        fruit.in_season = payload.in_season

    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(status_code=400, detail="Fruit name must be unique.")
    session.refresh(fruit)
    global LAST_MODIFIED
    LAST_MODIFIED = time.time()
    CACHE.clear()
    return Fruit.model_validate(fruit)


@app.delete("/fruit/{fruit_id}", status_code=204, response_class=Response)
def delete_fruit(fruit_id: int, session: Session = Depends(get_session)) -> Response:
    fruit = session.get(FruitModel, fruit_id)
    if not fruit:
        raise HTTPException(status_code=404, detail="Fruit not found.")
    session.delete(fruit)
    session.commit()
    global LAST_MODIFIED
    LAST_MODIFIED = time.time()
    CACHE.clear()
    return Response(status_code=204)


@app.on_event("startup")
def on_startup():
    # Ensure tables exist (useful for SQLite/local dev); prefer Alembic migrations in deployment.
    Base.metadata.create_all(bind=engine)
    # Ensure pg_trgm available when using Postgres (for fuzzy).
    if engine.url.get_backend_name() == "postgresql":
        with engine.begin() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm"))
    with SessionLocal() as session:
        seed_database(session)
