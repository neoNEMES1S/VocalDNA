"""Only a job UUID travels through the broker."""
import os
from urllib.parse import quote
from uuid import UUID

from celery import Celery
import psycopg
from psycopg.types.json import Jsonb

from services.api import Features, summarize

broker = "redis://:" + quote(os.environ["REDIS_PASSWORD"], safe="") + "@redis:6379/0"
queue = Celery("vocaldna", broker=broker)
queue.conf.update(
    task_ignore_result=True, accept_content=["json"], task_serializer="json",
    worker_prefetch_multiplier=1, task_acks_late=True,
    beat_schedule={"recover-and-expire": {"task":"health.sweep","schedule":30.0}},
)


@queue.task(name="features.summarize", autoretry_for=(psycopg.OperationalError,),
            retry_backoff=True, max_retries=3)
def analyze(job_id: str):
    key = UUID(job_id)
    with psycopg.connect() as db:
        row = db.execute("""SELECT payload FROM jobs WHERE id=%s AND status='queued'
                        AND expires_at>now() FOR UPDATE SKIP LOCKED""", (key,)).fetchone()
        if not row:
            return
        try:
            result = Jsonb(summarize(Features.model_validate(row[0])))
            status = "completed"
        except (ValueError, TypeError):
            status, result = "failed", None
        db.execute("UPDATE jobs SET status=%s,result=%s,payload=NULL WHERE id=%s",
                   (status, result, key))


@queue.task(name="health.sweep")
def sweep():
    with psycopg.connect() as db:
        db.execute("DELETE FROM sessions WHERE expires_at<=now()")
        db.execute("DELETE FROM jobs WHERE expires_at<=now()")
        db.execute("DELETE FROM shared_summaries WHERE expires_at<=now()")
        queued = db.execute("SELECT id FROM jobs WHERE status='queued' ORDER BY expires_at LIMIT 100").fetchall()
    for (key,) in queued:
        analyze.delay(str(key))
