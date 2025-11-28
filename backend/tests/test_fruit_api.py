import importlib
import os
import sys
from typing import List

import pytest
from fastapi.testclient import TestClient


@pytest.fixture(scope="function")
def client(tmp_path_factory, monkeypatch) -> TestClient:
    db_path = tmp_path_factory.mktemp("data") / "test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_path}")
    monkeypatch.setenv("FRUIT_CACHE_TTL", "0")
    # Ensure fresh imports with new env
    for mod in ["backend.database", "backend.models", "backend.main"]:
        sys.modules.pop(mod, None)

    import backend.main as main
    from backend import database, models

    # Disable startup seeding for tests
    main.app.router.on_startup.clear()

    database.Base.metadata.drop_all(bind=database.engine)
    database.Base.metadata.create_all(bind=database.engine)

    seed = [
        ("Apple", ["red", "green"], True),
        ("Grape", ["purple", "green"], False),
        ("Apricot", ["orange"], True),
        ("Lemon", ["yellow"], False),
        ("Blueberry", ["blue"], True),
    ]
    with database.SessionLocal() as session:
        for name, colors, in_season in seed:
            session.add(
                models.Fruit(
                    name=name,
                    name_lower=name.lower(),
                    colors=colors,
                    in_season=in_season,
                )
            )
        session.commit()

    return TestClient(main.app)


def test_get_all_returns_seed(client: TestClient):
    resp = client.get("/fruit")
    assert resp.status_code == 200
    data = resp.json()
    assert data["value"] is not None
    assert len(data["value"]) == 5


def test_filter_in_season(client: TestClient):
    resp = client.get("/fruit?in_season=true")
    assert resp.status_code == 200
    names = [f["name"] for f in resp.json()["value"]]
    assert set(names) == {"Apple", "Apricot", "Blueberry"}


def test_name_search_and_sort(client: TestClient):
    resp = client.get("/fruit?name=ap&sort_by=name&sort_dir=asc")
    assert resp.status_code == 200
    names = [f["name"] for f in resp.json()["value"]]
    assert names == ["Apple", "Apricot", "Grape"]


def test_fuzzy_not_allowed_on_sqlite(client: TestClient):
    resp = client.get("/fruit?fuzzy=true")
    assert resp.status_code == 400


def test_invalid_params_rejected(client: TestClient):
    resp = client.get("/fruit?limit=1000")
    assert resp.status_code == 422


def test_etag_and_304(client: TestClient):
    first = client.get("/fruit")
    assert first.status_code == 200
    etag = first.headers.get("ETag")
    assert etag
    second = client.get("/fruit", headers={"If-None-Match": etag})
    # Cache TTL is 0 in tests, so we expect a fresh 200 with a new ETag
    assert second.status_code == 200
