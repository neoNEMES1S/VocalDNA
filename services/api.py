"""Single-process local contract implementation. The web client does not call it."""
import asyncio
from contextlib import asynccontextmanager, suppress
from dataclasses import dataclass, field
from hashlib import sha256
from secrets import token_urlsafe
from time import monotonic
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from services.catalogue import routes
from pydantic import BaseModel, ConfigDict, Field


class Consent(BaseModel):
    model_config = ConfigDict(extra="forbid")
    purpose: Literal["derived_analysis"]
    notice_version: Literal["local-v1"]
    granted: bool = Field(strict=True)


class Features(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False, strict=True)
    consent_id: str = Field(max_length=36)
    mode: Literal["speaking", "singing", "freestyle"]
    duration_s: float = Field(ge=15, le=60.5)
    # One frame per 20 ms, including nulls.
    pitch_hz: list[Annotated[float, Field(ge=50, le=1200)] | None] = Field(
        min_length=740, max_length=3025
    )


@dataclass
class Job:
    digest: bytes
    id: UUID = field(default_factory=uuid4)
    task: asyncio.Task | None = None
    status: str = "queued"
    result: dict | None = None

    def clear(self):
        if self.task and not self.task.done():
            self.task.cancel()
        self.status, self.result = "canceled", None


@dataclass
class Guest:
    expires: float
    consent: str | None = None
    jobs: dict[str, Job] = field(default_factory=dict)

    def clear(self):
        for job in self.jobs.values():
            job.clear()
        self.jobs.clear()
        self.consent = None


sessions: dict[bytes, Guest] = {}
buckets: dict[str, tuple[float, int]] = {}
TTL = 900


def sweep():
    now = monotonic()
    for key, guest in list(sessions.items()):
        if guest.expires <= now:
            guest.clear()
            del sessions[key]
    for key, (end, _) in list(buckets.items()):
        if end <= now:
            del buckets[key]


async def janitor():
    while True:
        await asyncio.sleep(5)
        sweep()


@asynccontextmanager
async def lifespan(_app):
    task = asyncio.create_task(janitor())
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task
        for guest in sessions.values():
            guest.clear()
        sessions.clear()
        buckets.clear()


app = FastAPI(lifespan=lifespan)
app.include_router(routes())


def failure(status, code):
    headers = {"Cache-Control": "no-store"}
    if status == 429:
        headers["Retry-After"] = "60"
    return JSONResponse({"error": {"code": code, "message": code.replace("_", " "),
                         "request_id": str(uuid4()), "retryable": status in (429, 503),
                         "details": {}}}, status_code=status, headers=headers)


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    return failure(422, "invalid_fields")


@app.exception_handler(HTTPException)
async def http_error(request, exc):
    return failure(exc.status_code, exc.detail)


@app.middleware("http")
async def guard(request: Request, call_next):
    sweep()
    host = request.client.host if request.client else "local"
    end, count = buckets.get(host, (monotonic() + 60, 0))
    if count >= 120:
        return failure(429, "rate_limited")
    buckets[host] = (end, count + 1)
    if request.method == "POST":
        size = request.headers.get("content-length", "")
        if not size.isascii() or not size.isdecimal() or len(size) > 6 or int(size) > 65536:
            return failure(413, "invalid_length")
        if "transfer-encoding" in request.headers:
            return failure(413, "streaming_disabled")
        if int(size) and request.headers.get("content-type", "").split(";")[0] != "application/json":
            return failure(415, "json_only")
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/v1/capabilities")
async def capabilities():
    return {"derived_analysis": "local-v1", "uploads": False,
            "catalogue": "no_licensed_provider", "lyrics": "no_licensed_provider",
            "expression": "no_validated_model", "perception": "no_listener_corpus",
            "language_detection": "no_validated_model", "matching": "no_licensed_corpus"}


@app.post("/v1/guest")
async def create_guest():
    if len(sessions) >= 256:
        raise HTTPException(503, "capacity")
    token = token_urlsafe(32)
    sessions[sha256(token.encode()).digest()] = Guest(monotonic() + TTL)
    return {"token": token, "expires_in_s": TTL}


async def owner(authorization: str = Header("")):
    if authorization.startswith("Bearer "):
        guest = sessions.get(sha256(authorization[7:].encode()).digest())
        if guest and guest.expires > monotonic():
            return guest
    raise HTTPException(401, "invalid_session")


Session = Annotated[Guest, Depends(owner)]


@app.post("/v1/consents")
async def consent(body: Consent, guest: Session):
    if body.granted:
        guest.consent = guest.consent or str(uuid4())
    else:
        guest.clear()
    return {"consent_id": guest.consent}


def summarize(features: Features):
    valid = sorted(v for v in features.pitch_hz if v is not None)
    ratio = len(valid) / len(features.pitch_hz)
    result = {"mode": features.mode, "source": "client_supplied",
              "voiced_fraction": ratio, "status": "insufficient_quality"}
    if ratio >= .1:
        result.update(status="partial", f0_median_hz=valid[round((len(valid)-1)*.5)],
                      f0_mean_hz=sum(valid)/len(valid))
    return result


async def run_job(job: Job, body: Features):
    job.status = "running"
    try:
        for attempt in range(3):
            await asyncio.sleep(0)
            try:
                job.result = summarize(body)
                job.status = "completed"
                return
            except TimeoutError:
                if attempt == 2:
                    raise
                await asyncio.sleep(.05 * 2**attempt)
    except Exception:
        job.status = "failed"


@app.post("/v1/analyses", status_code=202)
async def submit(body: Features, guest: Session,
                 idempotency_key: str = Header(min_length=1, max_length=128)):
    if not guest.consent or body.consent_id != guest.consent:
        raise HTTPException(403, "consent_required")
    if abs(len(body.pitch_hz) - body.duration_s * 50) > 4:
        raise HTTPException(422, "invalid_frame_count")
    digest = sha256(body.model_dump_json().encode()).digest()
    job = guest.jobs.get(idempotency_key)
    if job is None:
        if len(guest.jobs) >= 16:
            raise HTTPException(429, "guest_job_limit")
        job = guest.jobs[idempotency_key] = Job(digest)
        job.task = asyncio.create_task(run_job(job, body))
    elif job.digest != digest:
        raise HTTPException(409, "key_reused")
    return {"job_id": job.id}


def owned_job(guest, job_id):
    for job in guest.jobs.values():
        if job.id == job_id:
            return job
    raise HTTPException(404, "not_found")


@app.get("/v1/analyses/{job_id}")
async def status(job_id: UUID, guest: Session):
    job = owned_job(guest, job_id)
    return {"status": job.status, "report_id": job_id if job.result else None}


@app.get("/v1/reports/{job_id}")
async def report(job_id: UUID, guest: Session):
    result = owned_job(guest, job_id).result
    if not result:
        raise HTTPException(404, "not_found")
    return result


@app.delete("/v1/analyses/{job_id}")
@app.delete("/v1/reports/{job_id}")
async def cancel(job_id: UUID, guest: Session):
    owned_job(guest, job_id).clear()
    return {"status": "canceled"}
