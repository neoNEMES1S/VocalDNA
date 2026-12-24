"""Rights-filtered catalogue boundary. No upstream provider is configured."""
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Protocol
from unicodedata import normalize

from fastapi import APIRouter, HTTPException, Query


@dataclass(frozen=True)
class Grant:
    source: str
    approval: str
    territories: frozenset[str]
    expires: datetime
    uses: frozenset[str]

    def permits(self, use: str, region: str) -> bool:
        return bool(self.source.strip() and self.approval.strip()
                    and region in self.territories and use in self.uses
                    and self.expires.tzinfo is not None
                    and self.expires > datetime.now(timezone.utc))


@dataclass(frozen=True)
class Track:
    id: str
    title: str
    artist: str
    language: str
    genre: str
    aliases: tuple[str, ...]
    grant: Grant


@dataclass(frozen=True)
class Section:
    start_s: float
    end_s: float
    label: str
    verified: bool


class Provider(Protocol):
    def catalogue(self) -> tuple[Track, ...]: ...
    def lyrics(self, track: Track) -> tuple[Grant, list[str]] | None: ...
    def sections(self, track: Track) -> tuple[Grant, list[Section]] | None: ...


def canonical(text):
    return normalize("NFKC", text).casefold().strip()


def routes(provider: Provider | None = None):
    router = APIRouter(prefix="/v1")
    territory = Query(pattern="^[A-Z]{2}$")

    def available(region):
        if provider is None:
            raise HTTPException(503, "no_licensed_provider")
        return [t for t in provider.catalogue() if t.grant.permits("metadata", region)]

    def lookup(track_id, region):
        for t in available(region):
            if t.id == track_id:
                return t
        raise HTTPException(404, "not_found")

    @router.get("/catalog/search")
    async def search(region: str = territory, q: str = Query("", max_length=120),
                     lang: str = "", artist: str = "", genre: str = "",
                     cursor: int = Query(0, ge=0)):
        matches = []
        for t in available(region):
            if lang and t.language != lang:
                continue
            if artist and canonical(t.artist) != canonical(artist):
                continue
            if genre and canonical(t.genre) != canonical(genre):
                continue
            if not any(canonical(q) in canonical(s) for s in (t.title,t.artist,*t.aliases)):
                continue
            matches.append({"id":t.id, "title":t.title, "artist":t.artist,
                            "language":t.language, "genre":t.genre, "source":t.grant.source})
        return {"tracks":matches[cursor:cursor+20],
                "next_cursor":cursor+20 if len(matches)>cursor+20 else None}

    @router.get("/tracks/{track_id}/lyrics")
    async def lyrics(track_id: str, region: str = territory):
        track = lookup(track_id, region)
        result = provider.lyrics(track)
        if not result or not result[0].permits("display",region):
            return {"status":"unavailable","reason":"no_lyrics_rights"}
        return {"status":"available","lines":result[1],"source":result[0].source}

    @router.get("/tracks/{track_id}/segments")
    async def segments(track_id: str, region: str = territory):
        track = lookup(track_id, region)
        result = provider.sections(track)
        if not result or not result[0].permits("sections",region):
            return {"status":"unavailable","reason":"no_section_rights"}
        items = [s for s in result[1] if s.verified and s.start_s >= 0 and 15 <= s.end_s-s.start_s <= 60]
        if not items:
            return {"status":"unavailable","reason":"no_verified_sections"}
        return {"status":"available","items":items,"source":result[0].source}

    return router
