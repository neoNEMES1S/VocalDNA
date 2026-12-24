"""Apply ordered PostgreSQL migrations under a transaction lock."""
from pathlib import Path

import psycopg


def migrate():
    with psycopg.connect() as db:
        db.execute("SELECT pg_advisory_xact_lock(731142)")
        db.execute("CREATE TABLE IF NOT EXISTS revisions (version text PRIMARY KEY)")
        for path in sorted(Path(__file__).with_name("migrations").glob("*.sql")):
            inserted = db.execute("INSERT INTO revisions VALUES (%s) ON CONFLICT DO NOTHING", (path.name,))
            if inserted.rowcount:
                db.execute(path.read_text())


if __name__ == "__main__":
    migrate()
