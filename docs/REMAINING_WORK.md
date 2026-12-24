# VocalDNA planning baseline

The [14-phase scorecard](PHASES.md) supersedes the original scheduling estimates below.

Planning baseline · 24 December 2026 · [implementation record](IMPLEMENTATION.md) at `7ccc6c9`

**Next outcome:** an invited tester on a supported phone can record, review, understand, export and delete a take without an account or an upload. Keep the current local app as the fallback for every optional integration. The original [roadmap](ROADMAP.md) remains the product scope.

## 1. First two weeks

Start with evidence for the highest-risk path. Estimates assume one full-time engineer, devices on hand and a reviewer available. Days are proposed working days, not release dates. If a check fails, record the failure and fix it before counting that environment as supported.

| Order | Work and primary files | Acceptance evidence |
|---|---|---|
| Days 1–2 · Reproducible checks | Run the manual workflow in an approved environment. Split Chromium mic simulation from Firefox and WebKit layout and capability tests in `playwright.config.ts` and `tests/browser.spec.ts`. Add a reproducible device checklist. | Clean checkout passes install, lint, typecheck, production build, Node and Python suites. Publish a per-browser results table. Mark unsupported mic simulation explicitly. |
| Days 3–4 · Real capture | Test iOS Safari and Android Chrome over HTTPS. Cover default and changed input, deny/retry, backgrounding, calls, disconnection, pause, repeated starts, 15/60 s boundaries and seeking. Inspect `apps/web/audio/capture.ts` and `apps/web/app/studio/page.tsx`. | Record device, OS, browser, codec, decoded duration and pass/fail. Confirm no stuck mic, orphan context, late stream, stale playback or lost completed take on internal navigation. No raw files in tickets. |
| Day 5 · Privacy regression | Test cancellation during decode, worker failure, deletion, retake, tab exit and preference reset. Inspect all network methods, storage, service workers and logs for sensitive data. | No voice, lyrics or measurements leave guest mode. Verify URL revocation, worker termination, summary removal, and that downloaded files remain under the user's control. |
| Days 6–8 · Measurement reliability | Extend `tests/dsp.test.mjs` and `tests/insights.test.mjs` with codec round trips, sample rates, octave jumps, clipped transients, drift, missing frames and unstable repeat boundaries. Benchmark worker time separately from decode. | Regression fixtures cover the supported formats. Chart, note labels, range and exports agree with accepted frames. Weak input produces useful guidance. Log unsupported cases and separate synthetic from real-voice results. |
| Days 9–10 · End-to-end review | Run the core path on both phones using keyboard or assistive input where applicable. Re-test fixes and prioritize defects. | Attach a revision-specific scorecard to [the implementation record](IMPLEMENTATION.md). Include failed checks, owners and retest dates. Any privacy leak, stuck microphone, loss of a completed take or inaccessible primary action blocks invitations. |

**First pull request:** browser test projects, independent capability checks, a manual phone matrix and one end-to-end regression for late permission or cancellation during processing. Keep this change independent of provider and model work.

## 2. Local beta and release

Budget a further **3–5 engineering weeks** after the first two, subject to device findings. External review, translation turnaround, recruitment and data collection can extend elapsed time. The following work can overlap when reviewers are available.

| Workstream | Delivery | Exit criteria |
|---|---|---|
| P1 / P5 · Language and accessibility | Move all consent, errors, prompter, playback, export and report text into next-intl. Review English, Hindi, Hinglish as a user preference, Punjabi, Urdu, Tamil, Telugu and Bengali. Preserve independent UI, song, recording, region and artist preferences. | Native review for each offered language. Check mixed-script RTL, LTR time axes, 200% zoom, 44px controls, visible focus, dialog and screen-reader flow, reduced motion, both themes and all six widths. Run axe on recording, error, demo and populated result states. Document WCAG 2.2 AA gaps. |
| P2 / P4 · Acoustics and results | Validate speech, singing, hum and range exercises on consented, independently annotated samples. Track cents error, voiced F1, octave errors, missingness and failure by device and register. Review replay alignment and PNG privacy. | Pre-register sample sizes and thresholds. Proposed pilot targets from [ML spec](ML_SPECIFICATION.md) are median absolute error below 50 cents and voiced F1 at least 0.85 on high-quality input. Report uncertainty and failures by slice. Withhold unreliable values. Confirm both card sizes exclude audio and lyrics. |
| P2 / P4 · Remaining report depth | Add aligned intensity and dynamics, note variation, spectrum and accessible alternatives. Evaluate timbre, harmonics, formants and voice quality only on suitable segments. Decide whether descriptive archetypes add value. | Each visible measure has units, method, version, limitations, repeatable validation and unavailable conditions. Keep unvalidated descriptors disabled. A pitch drawing makes no identity claim. |
| P5 · Performance and operations | Profile representative devices, cold navigation, long takes, visualizer frame pacing and battery use. Define aggregate opt-in events for completion, retakes and failure categories. Test disabled telemetry, production headers, dependency scans and rollback. | Measure LCP p75 under 2.5 s and 30 s analysis p95 under 15 s. Test sustainable rendering with adaptive fallback and idle suspension. Record sample counts and device mix. No sensitive telemetry. Demonstrate rollback to a known revision. |
| P5 · Invited beta | Owner and privacy reviewer approve audience, age policy, regions, notice, withdrawal, support and private HTTPS hosting. Recruit consenting participants only after approval. | Review completion, retake reasons, report comprehension, accessibility and deletion feedback. Resolve blockers, rerun failed checks and obtain an explicit owner decision before any public release. |

If validation is delayed, run an internal capture and usability review with unverified outputs withheld. A local beta does not require a production API, paid catalogue, accounts or model outputs. A broader release requires separate evidence for every enabled capability.

## 3. Parallel work with external dependencies

Begin rights and data planning now. Estimate integration dates once access, allowed uses and representative data are known.

### A. Music discovery and recommendations · P2 → P4

1. Product and rights reviewers document separate permissions for metadata, artwork, lyrics, synchronization, sections, backing audio, melody extraction and recommendations. Record provider, territories, expiry, caching, attribution, source and revocation. Select a pilot language and territory based on actual coverage.
2. Engineering connects one approved adapter to `services/catalogue.py`. Resolve territory on the trusted backend. Add track detail, album and artist results, aliases, transliteration, genre, language and artist filters, keyboard suggestions, pagination, offline and provider failure handling. Keep demo fixtures isolated.
3. Implement a track-to-Studio handoff. Verify section provenance and bounds, 15–60 s selection, draggable handles and keyboard equivalents. Enable teleprompter highlighting, auto-scroll, manual seek and section jumps only for authorized timings. Retain the existing user-authorized manual fallback.
4. Add explainable fits only where licensed melody, tessitura, key and a confirmed comfortable range are available. Show a suggested transposition and its reasoning. Test expired grants, missing notes, restricted territories, provider outage and cache invalidation. No invented match scores.

### B. Optional cloud processing · P2 / P5

1. Choose the first feature that truly needs persistence. Reconcile [development API](LOCAL_API.md) and [v1 proposal](API_SPECIFICATION.md), generate typed clients and contract fixtures. Keep guest use independent.
2. Introduce PostgreSQL migrations, scoped authorization, a durable queue and workers behind adapters. Add idempotency, bounded retries, cancel, timeout, dead-letter handling and expiry. Prove tenant isolation, restart recovery and deletion during active work.
3. Allow derived features only after a separate opt-in. Introduce raw audio only for a justified, approved use, with a separate notice, private object storage, short-lived scoped access, decoder isolation, size and duration limits, quotas, purge verification and redacted logs.
4. Security and privacy reviewers verify consent withdrawal, export, backup expiry, abuse limits, observability, cost caps and incident recovery. Test a failed deployment and rollback before switching on any cloud route. Keep training, account retention and sharing separate.

### C. Model research and style comparisons · P3 → P4

1. Secure approved evaluation and training rights separately. Inventory language, mode, device, artist, session and song coverage. Lock splits, baselines, minimum samples and thresholds before fitting. Use [the offline evaluator](../ml/README.md) and independent duplicate checks.
2. Start with one speech or singing slice. Evaluate optional language identification separately, including mixed-language abstention and manual override. Compare expression predictions against baselines, report per-class F1, calibration, coverage, confidence intervals and subgroup failures. Apply the [proposed validation matrix](ML_SPECIFICATION.md) only after owner review.
3. Collect consented blind listener ratings with withdrawal, moderation and multiple raters. Measure agreement and uncertainty before developing perception estimates. Keep observed ratings, predicted impressions and expressed emotion distinct.
4. Build a style index only for rights-cleared, mode-matched aggregate profiles. Test against held-out performances, human rankings, pitch-only baselines, regional and global coverage, ranking stability and sparse-data abstention. Never use identity search.
5. Require a model card, versioned rights record, approved scope, rollback and disable switch per module and language. A failed slice remains unavailable even when another slice passes.

## 4. After beta

| Order | Increment | Prerequisite and completion test |
|---|---|---|
| 1 | Optional accounts, private history, preferences, export and deletion | Cloud controls passed. Account removal purges authorized data on schedule. Guest mode remains available. |
| 2 | Coaching, exercises and longer-term progress | Validated measures and user-selected baselines. Compare equivalent modes, disclose uncertainty and avoid diagnosis or pressure to strain. |
| 3 | Revocable links, listener sessions, friends, challenges and duets | Separate participant permissions, reporting, moderation and abuse review. Test withdrawal, blocked access, expiry and no private audio in public previews. |
| 4 | Studio editing, broader APIs and approved accompaniment | Establish input and output rights, provider cost approval and quotas. Preserve originals, support undo and distinguish edited playback from measured input. |
| 5 | Wider languages and business experiments | Native review and support capacity for each addition. Validate demand and pricing before billing. Keep basic guest recording and reporting available. |

## 5. Decisions and tracking

| Decision | Needed by | Suggested default |
|---|---|---|
| Beta scope, phones, reviewers and languages | Before device review and recruitment | Local guest journey, iOS Safari and Android Chrome. Prioritize English and Hindi review first. Retain all eight as localization targets. |
| Hosting budget, audience, support and legal review | Before any external test | Private review only until approved. No paid or public services by default. |
| Catalogue pilot, territories and licensed uses | Before provider connection | Continue authorized manual lyrics and labelled demo search. |
| Data rights, participants, sample sizes and model release criteria | Before collection or model fitting | No collection, training or inference by default. |
| First persistent feature and retention limits | Before cloud integration | Keep summaries in the current tab and audio transient. |

Every milestone should record the revision, owner, environments, acceptance evidence, known limitations, rollback and next decision. Update [implementation status](IMPLEMENTATION.md) and [operations](OPERATIONS.md) after verification. Do not mark a gate passed solely because its code or checklist exists.
