import os
import tempfile
import pytest
from app import create_app, db


class TestConfig:
    SQLALCHEMY_DATABASE_URI = "sqlite://"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    API_KEY = "test-key"


@pytest.fixture
def client():
    app = create_app(TestConfig)
    with app.test_client() as c:
        yield c


def auth(c, method, url, **kw):
    kw.setdefault("headers", {})["X-API-Key"] = "test-key"
    return getattr(c, method)(url, **kw)


def test_health(client):
    assert client.get("/health").status_code == 200


def test_requires_key(client):
    assert client.get("/api/v1/tasks").status_code == 401


def test_crud(client):
    r = auth(client, "post", "/api/v1/tasks", json={"title": "write tests"})
    assert r.status_code == 201
    tid = r.get_json()["id"]

    r = auth(client, "get", f"/api/v1/tasks/{tid}")
    assert r.get_json()["title"] == "write tests"

    r = auth(client, "patch", f"/api/v1/tasks/{tid}", json={"done": True})
    assert r.get_json()["done"] is True

    r = auth(client, "delete", f"/api/v1/tasks/{tid}")
    assert r.status_code == 204
