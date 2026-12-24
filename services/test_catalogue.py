from dataclasses import replace
from datetime import datetime, timedelta, timezone
from fastapi import FastAPI
from fastapi.testclient import TestClient
from services.catalogue import Grant, Track, Section, routes
from services.api import app


def test_disabled_default():
    with TestClient(app) as client:
        assert client.get("/v1/catalog/search?region=IN").status_code == 503


def test_separate_grants_and_provenance():
    now = datetime.now(timezone.utc)
    grant = Grant("test","fixture",frozenset(["IN"]),now+timedelta(days=1),frozenset(["metadata"]))
    track = Track("one","परीक्षण","Fixture","hi","test",("parikshan",),grant)

    class Fixture:
        def catalogue(self):
            return (track, replace(track,id="expired",grant=replace(grant,expires=now)),
                    replace(track,id="missing",grant=replace(grant,approval="")))

        def lyrics(self, track):
            return grant, ["must not be returned"]

        def sections(self, track):
            return replace(grant,uses=frozenset(["sections"])),[Section(0,20,"fixture",False)]

    testing = FastAPI()
    testing.include_router(routes(Fixture()))
    with TestClient(testing) as client:
        for term in ("parikshan","परीक्षण"):
            response = client.get("/v1/catalog/search",params={"region":"IN","q":term})
            assert [t["id"] for t in response.json()["tracks"]] == ["one"]
        assert not client.get("/v1/catalog/search?region=US").json()["tracks"]
        assert client.get("/v1/tracks/one/lyrics?region=IN").json()["status"] == "unavailable"
        assert client.get("/v1/tracks/one/segments?region=IN").json()["status"] == "unavailable"
