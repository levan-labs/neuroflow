import json

import pytest
from fastapi.testclient import TestClient

import main

client = TestClient(main.app)


class FakeModel:
    def __init__(self, payload=None, error=None):
        self.payload = payload
        self.error = error

    def generate_content(self, prompt):
        if self.error:
            raise self.error
        return type("FakeResponse", (), {"text": json.dumps(self.payload)})()


@pytest.fixture
def with_api_key(monkeypatch):
    monkeypatch.setattr(main, "api_key", "test-key")


def use_fake_model(monkeypatch, model):
    monkeypatch.setattr(main.genai, "GenerativeModel", lambda *args, **kwargs: model)


def test_health_returns_ok():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


def test_metrics_endpoint_exposes_prometheus_data():
    client.get("/api/health")
    res = client.get("/metrics")
    assert res.status_code == 200
    assert "http_requests_total" in res.text


def test_empty_task_is_rejected(with_api_key):
    res = client.post("/api/breakdown", json={"task": "   "})
    assert res.status_code == 400


def test_too_long_task_is_rejected(with_api_key):
    res = client.post("/api/breakdown", json={"task": "x" * 501})
    assert res.status_code == 422


def test_unsupported_language_is_rejected(with_api_key):
    res = client.post("/api/breakdown", json={"task": "clean desk", "language": "fr"})
    assert res.status_code == 422


def test_missing_api_key_returns_500(monkeypatch):
    monkeypatch.setattr(main, "api_key", None)
    res = client.post("/api/breakdown", json={"task": "clean desk"})
    assert res.status_code == 500


def test_breakdown_returns_expected_schema(monkeypatch, with_api_key):
    payload = {
        "category": "Cleaning",
        "steps": [{"step": i, "text": f"step {i}"} for i in range(1, 5)],
    }
    use_fake_model(monkeypatch, FakeModel(payload=payload))

    res = client.post("/api/breakdown", json={"task": "clean desk", "language": "en"})

    assert res.status_code == 200
    body = res.json()
    assert body["task"] == "clean desk"
    assert body["category"] == "Cleaning"
    assert [s["step"] for s in body["steps"]] == [1, 2, 3, 4]


def test_ai_failure_does_not_leak_internal_error(monkeypatch, with_api_key):
    use_fake_model(monkeypatch, FakeModel(error=RuntimeError("secret internal detail")))

    res = client.post("/api/breakdown", json={"task": "clean desk"})

    assert res.status_code == 502
    assert "secret internal detail" not in res.text
