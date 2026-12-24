CREATE TABLE IF NOT EXISTS shared_summaries (
 token_hash bytea PRIMARY KEY,
 summary_id uuid NOT NULL REFERENCES summaries(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '1 hour',
 notice_version text NOT NULL
);
CREATE INDEX IF NOT EXISTS shared_expiry ON shared_summaries(expires_at);
