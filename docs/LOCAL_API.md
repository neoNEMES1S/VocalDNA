# Development API

Use Python 3.11 in a virtual environment with `pip install -r services/requirements.txt`. Run `python -m uvicorn services.api:app --host 127.0.0.1 --no-access-log` from the project root. See /docs for the generated contract. Test with `python -m pytest services ml`. This single-process development service has no deployment configuration. Keep it on loopback. The guest web application makes zero calls to it.

GET /v1/capabilities advertises exclusions. POST /v1/guest returns a bearer token for 900 seconds. Authenticate subsequent calls with the Authorization header. POST /v1/consents accepts purpose derived_analysis, notice_version local-v1 and a boolean granted. The development notice permits summarizing supplied pitch frames in memory for this session only. Never submit real data without the participant's explicit consent. Setting granted false clears the jobs and reports.

POST /v1/analyses requires Idempotency-Key, consent_id, duration_s, mode and pitch_hz with nulls at unvoiced frames. Results summarize client-provided values only. This subset has no raw upload or inference. Poll GET /v1/analyses/{id} and read GET /v1/reports/{id} on completion. DELETE either path clears results, cancels pending computation and leaves the key reserved. Revoke consent to clear all keys. Server restart discards everything. Sessions become inaccessible at expiry with a five-second cleanup sweep.

The service bounds requests to 64 KiB, 120 requests per minute per client host, 256 sessions and 16 jobs per session. Transient timeouts receive two retries. Production needs a trusted ingress, distributed limits, durable worker lifecycle, private storage policies, audited consent and security review. No schema migration or secrets are required for this subset.
