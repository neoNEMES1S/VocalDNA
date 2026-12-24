# Architecture
## Design principles
Modular monolith with isolated workers, typed adapters, privacy-by-default, local-first guest mode, no mandatory auth. Progressively enable licensed/validated modules. PWA optional; no cache of private audio/reports by service worker. 
```mermaid
flowchart TD
  UI[Next.js responsive web] --> Audio[Browser capture and local DSP]
  UI --> API[FastAPI]
  API --> Catalog[Music and lyrics adapters]
  API --> Jobs[Redis job queue]
  Jobs --> Worker[CPU audio / optional GPU inference]
  Worker --> Models[Acoustic / emotion / perception / style]
  API --> DB[(PostgreSQL + pgvector)]
  API --> Store[(Private object storage)]
  Worker --> DB
  Worker --> Store
```
## Stack
Next.js + React + TypeScript; Tailwind + accessible shadcn-style primitives; next-intl; Zustand local studio state and TanStack Query server state; Motion/GSAP only if warranted; Canvas/WebGL or 2D fallback; Web Audio API AnalyserNode and AudioWorklet/MediaRecorder. FastAPI/Pydantic, Python, NumPy/SciPy, librosa, Parselmouth, openSMILE subject to license, torch/TorchCREPE; model adapters for multilingual ASR and emotion. PostgreSQL + pgvector, Redis + Celery, S3 private buckets, Docker Compose dev; Vercel frontend, AWS ECS/Fargate CPU and GPU-capable worker infrastructure if required. GitHub Actions CI, Sentry and OpenTelemetry redacted. Verify runtime versions/OS/browser and licensing before pinning.
## Data flow
1. Locale resolver uses browser preferences and optional coarse country, persists only preferences.
2. Catalog gateway caches permitted metadata, normalizes track IDs, language, availability, rights and timing. Separate lyrics provider; no unsupported search fabricated.
3. On gesture getUserMedia; browser feature-detects formats (WebM/Opus, MP4/AAC where supported); tracks and context released when done. AudioWorklet yields PCM or capture Blob; live analyser data not transmitted. Check sample quality and allow playback/retake locally.
4. Local DSP computes F0 and waveform with Web Worker; only decoded audio or minimal derived features uploaded with explicit user choice. Server receives short-lived upload, validates MIME by decoding, duration/size/sample rate, rejects malformed/oversized. Canonical mono PCM 16–48k chosen per model, retain original only if expressly saved.
5. Job idempotency key + queued/running/completed/partial/failed/canceled; stage-specific status; quality check then acoustic extraction, optional LID, optional model inference, style similarity and song fit. Missing gates return reason, not fake values. Delete ephemeral raw audio automatically.
6. API returns typed report, model and corpus versions, quality status, measurements, gated results, provenance. User can export local card; account save is separate consent. 
## Modules and repository
```
apps/web/{app,components,features/{discovery,recording,visualizer,lyrics,results},hooks,i18n,styles}
services/api/{routers,domain,providers,db,schemas}
services/worker/{audio,emotion,perception,matching,recommendation}
packages/{ui,audio-engine,shared-types}
ml/{datasets,training,evaluation,experiments,model-cards}
infrastructure/{docker,terraform,ci}
tests/{unit,integration,e2e,fixtures}
docs/ design/
```
Keep one deployable API and worker package until load proves split needed. Compose frontend/backend/db/redis/worker locally; GPU optional. Adapter interfaces CatalogProvider, LyricsProvider, SectionProvider, LanguageDetector, AcousticEngine, EmotionEngine, PerceptionEngine, StyleIndex, SongFitEngine. Fake adapters only for explicit demo/test environment. 
## Persistence
Account (id, locale, scopes, consent IDs); Preference; Recording (id, owner/guest token, mode, locale, duration, storage pointer if permitted, expires_at, consent); AnalysisJob; Report (version, quality, feature JSON, confidence, model outputs); ArtistProfile (artist id, mode/language, licensed corpus provenance, aggregated style vector, uncertainty, version, validity); Track (provider ID, metadata, locale, rights, ranges/tessitura version); Segment (timing provenance, section type); ConsentEvent; ListenerRating (pseudonym, consent, recording, rubric, rating); DeletionJob. Index owner, job status, TTL and ANN on validated style embeddings. Enforce tenant isolation; avoid voice embeddings for identity search.
## Failure and performance
Local mode without network; retry only safe requests with exponential backoff, idempotency keys; queue DLQ, cancellation, bounded tasks. Reject clipping/silence or uncertain F0; partial report for missing models. Targets LCP p75 <2.5s, visualizer up to 60 FPS (adaptive 30 on low-power), 30s analysis p95 <15s excluding upload as initial target, record 15–60s, minimum width 320px, WCAG 2.2 AA. Benchmark before claiming. Lazy load model/visualization chunks, no infinite animation offscreen, handle mobile background interruptions and Safari audio context requirements. 
## Tests
Unit DSP with known sine/chirp and noise; resample/decoder fixtures; contract OpenAPI; E2E Chrome/Firefox/WebKit incl. simulated mic, physical iOS/Android mic checks; responsive sizes and RTL; a11y keyboard/contrast/reduced motion; authorization, consent/revoke, deletion and abuse tests; provider unavailable states; ML gates in ML_SPECIFICATION. CI lint, typecheck, tests, build, dependency scan, migrations, smoke. Secrets only env/vault; never ship provider secrets to browser.
