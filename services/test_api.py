import time

import pytest
from fastapi.testclient import TestClient
from services import api


@pytest.fixture
def client():
    with TestClient(api.app) as client:
        yield client


def auth(client):
    token = client.post("/v1/guest").json()["token"]
    return {"Authorization": "Bearer " + token, "Idempotency-Key": "test"}


def grant(client, headers, granted=True):
    return client.post("/v1/consents", headers=headers, json={
        "purpose": "derived_analysis", "notice_version": "local-v1", "granted": granted
    }).json()["consent_id"]


def sample(consent_id):
    return {"consent_id": consent_id, "duration_s": 15,
            "mode": "singing", "pitch_hz": [220.0]*747}


def test_isolation_revoke_expire(client, monkeypatch):
    a, b = auth(client), auth(client)
    body = sample("missing")
    url = "/v1/analyses"
    assert client.post(url, headers=a, json=body).status_code == 403
    body["consent_id"] = grant(client, a)
    job = client.post(url, headers=a, json=body).json()["job_id"]
    assert client.post(url, headers=a, json=body).json()["job_id"] == job
    assert client.post(url, headers=a, json={**body,"mode":"speaking"}).status_code == 409
    report = "/v1/reports/" + job
    assert client.get(report, headers=b).status_code == 404
    assert client.delete(report, headers=b).status_code == 404
    assert client.get(report, headers=a).json()["f0_median_hz"] == 220
    grant(client, a, False)
    assert client.get(report, headers=a).status_code == 404
    monkeypatch.setattr(api, "monotonic", lambda: time.monotonic()+1000)
    assert client.get(report, headers=a).status_code == 401
    assert not api.sessions


def test_cancel_retry_and_silence(client, monkeypatch):
    a = auth(client)
    body = sample(grant(client, a))
    body["pitch_hz"] = [None] * 747
    count = 0
    real = api.summarize

    def retry(data):
        nonlocal count
        count += 1
        if count < 2:
            raise TimeoutError
        return real(data)

    monkeypatch.setattr(api, "summarize", retry)
    job = client.post("/v1/analyses", headers=a, json=body).json()["job_id"]
    time.sleep(.15)
    report = "/v1/reports/" + job
    assert client.get(report, headers=a).json()["status"] == "insufficient_quality"
    assert count == 2
    assert client.delete(report, headers=a).status_code == 200
    assert client.get(report, headers=a).status_code == 404
    count = 0
    job = client.post("/v1/analyses", headers={**a,"Idempotency-Key":"second"}, json=body).json()["job_id"]
    url = "/v1/analyses/" + job
    client.delete(url, headers=a)
    time.sleep(.1)
    assert client.get(url, headers=a).json()["status"] == "canceled"


def test_limits_and_redaction(client):
    a = auth(client)
    r = client.post("/v1/analyses", headers=a, json={"raw":"secret-sample"})
    assert r.status_code == 422 and "secret-sample" not in r.text
    assert client.post("/v1/analyses", headers=a, content=b"x"*70000).status_code == 413
    assert client.post("/v1/analyses", headers=a, content=b"x").status_code == 415
    assert client.get("/v1/capabilities").json()["uploads"] is False
    for _ in range(120):
        r = client.get("/v1/capabilities")
    assert r.status_code == 429 and r.headers["retry-after"] == "60"
