CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS accounts (
 id uuid PRIMARY KEY, handle text UNIQUE NOT NULL, password_hash text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash bytea PRIMARY KEY, account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
 expires_at timestamptz NOT NULL DEFAULT now() + interval '12 hours'
);
CREATE TABLE IF NOT EXISTS grants (
 id uuid PRIMARY KEY, account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
 purpose text NOT NULL CHECK (purpose IN ('analysis','history')),
 version text NOT NULL, granted_at timestamptz NOT NULL DEFAULT now(), UNIQUE(account_id,purpose)
);
CREATE TABLE IF NOT EXISTS jobs (
 id uuid PRIMARY KEY, grant_id uuid NOT NULL REFERENCES grants ON DELETE CASCADE,
 idem text NOT NULL, digest bytea NOT NULL, payload jsonb, result jsonb,
 status text NOT NULL CHECK(status IN ('queued','completed','failed','canceled')),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '15 minutes',
 UNIQUE(grant_id,idem)
);
CREATE TABLE IF NOT EXISTS summaries (
 id uuid PRIMARY KEY, grant_id uuid NOT NULL REFERENCES grants ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(), result jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS jobs_expiry ON jobs(expires_at);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
