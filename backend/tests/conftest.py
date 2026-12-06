import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

os.environ["DATABASE_URL"] = "sqlite:///./test_scope_aicte.db"

from app.main import app
from app.database import Base, engine, SessionLocal
from app.seed import seed_database


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    if os.path.exists("./test_scope_aicte.db"):
        os.remove("./test_scope_aicte.db")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield
    Base.metadata.drop_all(bind=engine)
    if os.path.exists("./test_scope_aicte.db"):
        os.remove("./test_scope_aicte.db")


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def get_token(client: TestClient, username: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]
