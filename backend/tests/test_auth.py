from app.config import settings
from tests.conftest import signup


def test_register_login_me(client):
    signup(client, "Me@Example.com")
    # 이메일은 소문자로 저장되므로 대소문자 달라도 로그인 가능
    res = client.post("/api/auth/login", json={"email": "me@example.com", "password": "password123"})
    assert res.status_code == 200
    token = res.json()["access_token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "me@example.com"


def test_duplicate_email(client):
    signup(client)
    res = client.post("/api/auth/register", json={"email": "me@example.com", "password": "password123"})
    assert res.status_code == 409


def test_wrong_password(client):
    signup(client)
    res = client.post("/api/auth/login", json={"email": "me@example.com", "password": "wrong-pass"})
    assert res.status_code == 401


def test_short_password(client):
    res = client.post("/api/auth/register", json={"email": "a@example.com", "password": "short"})
    assert res.status_code == 422


def test_signup_closed(client, monkeypatch):
    monkeypatch.setattr(settings, "allow_signup", False)
    res = client.post("/api/auth/register", json={"email": "a@example.com", "password": "password123"})
    assert res.status_code == 403


def test_requires_token(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401
