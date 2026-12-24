"""Opt-in account service for isolated testing. No recording upload endpoint."""
from hashlib import sha256
from secrets import token_urlsafe
from typing import Annotated, Literal
from uuid import UUID, uuid4

import psycopg
from psycopg.types.json import Jsonb
import redis
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from kombu.exceptions import OperationalError as BrokerError
from pydantic import BaseModel, ConfigDict, Field, SecretStr

from services.api import Features, failure, http_error, validation_error
from services.tasks import analyze, broker

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_exception_handler(RequestValidationError, validation_error)
app.add_exception_handler(HTTPException, http_error)
hasher = PasswordHasher()
dummy = hasher.hash(token_urlsafe(32))
limits = redis.Redis.from_url(broker, socket_timeout=2)


@app.middleware("http")
async def guard(request: Request, call_next):
    if request.method in ("POST", "PUT", "PATCH"):
        size = request.headers.get("content-length", "")
        if not size.isascii() or not size.isdecimal() or len(size)>6 or int(size)>65536 or "transfer-encoding" in request.headers:
            return failure(413, "invalid_length")
        if int(size) and request.headers.get("content-type","").split(";")[0] != "application/json":
            return failure(415, "json_only")
    host = request.client.host if request.client else "local"
    login = request.url.path in ("/v1/accounts","/v1/login")
    bucket = "limit:" + str(login) + sha256(host.encode()).hexdigest()
    try:
        count, _ = limits.pipeline().incr(bucket).expire(bucket, 60, nx=True).execute()
    except redis.RedisError:
        return failure(503, "rate_limit_unavailable")
    if count > (15 if login else 180):
        return failure(429, "rate_limited")
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    handle: str = Field(pattern=r"^[a-z0-9_]{3,32}$")
    password: SecretStr = Field(min_length=15, max_length=128)


def token_hash(value):
    return sha256(value.encode()).digest()


def session(db, account):
    token = token_urlsafe(32)
    db.execute("INSERT INTO sessions(token_hash,account_id) VALUES (%s,%s)", (token_hash(token),account))
    return {"token":token,"expires_in_s":43200}


@app.post("/v1/accounts",status_code=201)
def register(body: Credentials):
    with psycopg.connect() as db:
        key = uuid4()
        created = db.execute("""INSERT INTO accounts(id,handle,password_hash) VALUES (%s,%s,%s)
                             ON CONFLICT DO NOTHING""", (key,body.handle,hasher.hash(body.password.get_secret_value())))
        if not created.rowcount:
            raise HTTPException(409, "handle_unavailable")
        return session(db,key)


@app.post("/v1/login")
def login(body: Credentials):
    with psycopg.connect() as db:
        row = db.execute("SELECT id,password_hash FROM accounts WHERE handle=%s",(body.handle,)).fetchone()
        try:
            hasher.verify(row[1] if row else dummy,body.password.get_secret_value())
        except VerifyMismatchError:
            raise HTTPException(401,"invalid_credentials") from None
        if not row:
            raise HTTPException(401,"invalid_credentials")
        return session(db,row[0])


def authorize(authorization: str = Header("")):
    if not authorization.startswith("Bearer "):
        raise HTTPException(401,"invalid_session")
    digest = token_hash(authorization[7:])
    with psycopg.connect() as db:
        row = db.execute("SELECT account_id FROM sessions WHERE token_hash=%s AND expires_at>now()",
                         (digest,)).fetchone()
    if not row:
        raise HTTPException(401,"invalid_session")
    return row[0],digest


User = Annotated[tuple,Depends(authorize)]


@app.delete("/v1/session",status_code=204)
def logout(user:User):
    with psycopg.connect() as db:
        db.execute("DELETE FROM sessions WHERE token_hash=%s",(user[1],))


@app.delete("/v1/me",status_code=204)
def delete_user(user:User):
    with psycopg.connect() as db:
        db.execute("DELETE FROM accounts WHERE id=%s",(user[0],))


class Grant(BaseModel):
    model_config = ConfigDict(extra="forbid")
    purpose: Literal["analysis","history"]
    version: Literal["review-v1"]
    granted: bool = Field(strict=True)


@app.post("/v1/consents")
def permission(body:Grant,user:User):
    with psycopg.connect() as db:
        if not body.granted:
            db.execute("DELETE FROM grants WHERE account_id=%s AND purpose=%s",(user[0],body.purpose))
            return {"consent_id":None}
        row = db.execute("""INSERT INTO grants(id,account_id,purpose,version) VALUES (%s,%s,%s,%s)
                      ON CONFLICT(account_id,purpose) DO UPDATE SET version=excluded.version
                      RETURNING id""",(uuid4(),user[0],body.purpose,body.version)).fetchone()
        return {"consent_id":row[0]}


def require_grant(db,account,purpose,provided):
    found = db.execute("SELECT id FROM grants WHERE account_id=%s AND purpose=%s FOR UPDATE",
                       (account,purpose)).fetchone()
    if not found or str(found[0]) != str(provided):
        raise HTTPException(403,"consent_required")
    return found[0]


@app.post("/v1/analyses",status_code=202)
def submit(body:Features,user:User,idempotency_key:str=Header(min_length=1,max_length=128)):
    if abs(len(body.pitch_hz)-body.duration_s*50)>4:
        raise HTTPException(422,"invalid_frame_count")
    digest = token_hash(body.model_dump_json())
    with psycopg.connect() as db:
        grant = require_grant(db,user[0],"analysis",body.consent_id)
        prior = db.execute("SELECT id,digest FROM jobs WHERE grant_id=%s AND idem=%s",
                           (grant,idempotency_key)).fetchone()
        if prior:
            if prior[1] != digest:
                raise HTTPException(409,"key_reused")
            return {"job_id":prior[0]}
        key = uuid4()
        db.execute("""INSERT INTO jobs(id,grant_id,idem,digest,payload,status)
                   VALUES (%s,%s,%s,%s,%s,'queued')""",
                   (key,grant,idempotency_key,digest,Jsonb(body.model_dump())))
    try:
        analyze.apply_async(args=(str(key),),retry=False)
    except BrokerError:
        pass  # The periodic sweep re-enqueues committed pending rows.
    return {"job_id":key}


@app.get("/v1/analyses/{key}")
def get_job(key:UUID,user:User):
    with psycopg.connect() as db:
        row = db.execute("""SELECT status,result FROM jobs j JOIN grants g ON g.id=j.grant_id
                          WHERE j.id=%s AND g.account_id=%s AND expires_at>now()""",(key,user[0])).fetchone()
        if not row:
            raise HTTPException(404,"not_found")
        return {"status":row[0],"result":row[1]}


@app.delete("/v1/analyses/{key}",status_code=204)
def cancel(key:UUID,user:User):
    with psycopg.connect() as db:
        change = db.execute("""UPDATE jobs j SET payload=NULL,result=NULL,status='canceled'
                            FROM grants g WHERE g.id=j.grant_id AND j.id=%s AND g.account_id=%s""",(key,user[0]))
        if not change.rowcount:
            raise HTTPException(404,"not_found")


class Summary(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    consent_id: UUID
    mode: Literal["speaking","singing","freestyle"]
    median_hz: float = Field(ge=50,le=1200)
    low_hz: float = Field(ge=50,le=1200)
    high_hz: float = Field(ge=50,le=1200)


@app.post("/v1/me/reports",status_code=201)
def save(body:Summary,user:User):
    if not body.low_hz<=body.median_hz<=body.high_hz:
        raise HTTPException(422,"invalid_range")
    with psycopg.connect() as db:
        grant = require_grant(db,user[0],"history",body.consent_id)
        if db.execute("SELECT count(*) FROM summaries WHERE grant_id=%s",(grant,)).fetchone()[0]>=100:
            raise HTTPException(409,"history_full")
        key = uuid4()
        db.execute("INSERT INTO summaries(id,grant_id,result) VALUES (%s,%s,%s)",
                   (key,grant,Jsonb(body.model_dump(exclude={"consent_id"}))))
        return {"id":key}


@app.get("/v1/me/export")
@app.get("/v1/me/reports")
def history(user:User):
    with psycopg.connect() as db:
        rows = db.execute("""SELECT s.id,s.created_at,s.result FROM summaries s JOIN grants g ON g.id=s.grant_id
                          WHERE g.account_id=%s ORDER BY s.created_at DESC""",(user[0],))
        reports = [{"id":key,"created_at":ts,**data} for key,ts,data in rows]
        handle = db.execute("SELECT handle FROM accounts WHERE id=%s",(user[0],)).fetchone()
        purposes = db.execute("SELECT purpose FROM grants WHERE account_id=%s",(user[0],)).fetchall()
        return {"handle":handle[0],"reports":reports,"permissions":[g[0] for g in purposes]}


@app.delete("/v1/me/reports/{key}",status_code=204)
def remove(key:UUID,user:User):
    with psycopg.connect() as db:
        result = db.execute("""DELETE FROM summaries s USING grants g
                            WHERE s.grant_id=g.id AND s.id=%s AND g.account_id=%s""",(key,user[0]))
        if not result.rowcount:
            raise HTTPException(404,"not_found")


class ShareApproval(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version: Literal["link-v1"]
    granted: bool = Field(strict=True)


class LinkKey(BaseModel):
    model_config = ConfigDict(extra="forbid")
    key: SecretStr = Field(min_length=43, max_length=43)


@app.post("/v1/me/reports/{key}/shares",status_code=201)
def share(key:UUID,body:ShareApproval,user:User):
    if not body.granted:
        raise HTTPException(403,"approval_required")
    token = token_urlsafe(32)
    with psycopg.connect() as db:
        created = db.execute("""INSERT INTO shared_summaries(token_hash,summary_id,notice_version)
            SELECT %s,s.id,%s FROM summaries s JOIN grants g ON g.id=s.grant_id
            WHERE g.account_id=%s AND s.id=%s""",(token_hash(token),body.version,user[0],key))
        if not created.rowcount:
            raise HTTPException(404,"not_found")
        return {"key":token,"expires_in_s":3600}


@app.delete("/v1/me/reports/{key}/shares",status_code=204)
def revoke_share(key:UUID,user:User):
    with psycopg.connect() as db:
        db.execute("""DELETE FROM shared_summaries link USING summaries s,grants g
            WHERE link.summary_id=s.id AND s.grant_id=g.id AND s.id=%s AND g.account_id=%s""",
            (key,user[0]))


@app.post("/v1/shared")
def read_shared(body:LinkKey):
    with psycopg.connect() as db:
        result = db.execute("""SELECT s.result FROM shared_summaries link
            JOIN summaries s ON s.id=link.summary_id
            WHERE token_hash=%s AND expires_at>now()""",(token_hash(body.key.get_secret_value()),)).fetchone()
        if not result:
            raise HTTPException(404,"not_found")
        return result[0]
