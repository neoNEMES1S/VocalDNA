# VocalDNA phase scorecard

Code under review · `3d58e69` · [Device checklist](DEVICE_CHECKLIST.md) · [Isolated service](STACK.md)

**Next decision:** test the private build on both phones. Keep public access, third-party music, training, inference and billing disabled. A successful software test does not establish real-device performance, rights or model accuracy.

| Phase | Working or verified | Still required for completion |
|---|---|---|
| 1 · Recording | Three engines exercised silent input, encoding, decoding and disposal. Chromium simulated capture covers late permission, interruptions, decoding cancellation, pause/resume and report creation. | Physical iPhone Safari and Android Chrome results, real input routing, calls, long takes and annotated real-voice validation. |
| 2 · Discovery and karaoke | Up to twelve authorized songs in memory. Search title, artist, album and aliases, filter language and genre. Add ascending [mm:ss] lines and named sections in start-end seconds. Select 15–60 s using keyboard or touch. Optional backing through headphones. | No licensed public catalogue, automatic chorus detection or commercial lyrics. Continue with supplied material until agreements change. |
| 3 · Backend | PostgreSQL with pgvector, Redis, Celery, migrations, durable transient jobs, owner checks, erasure, expiry and retries tested in isolated Docker. | Production ingress, private storage and operational security review. No raw voice upload enabled. |
| 4 · Acoustics | Pitch, signal level, FFT spectrogram, centroid, roll-off, level spread, pitch-relative harmonic energy and time-aligned data tables. | Real annotated benchmarks, formant and voice quality reliability, validation of any further descriptors. |
| 5 · ML | Offline evaluation harness rejects missing rights and overlapping partitions. | Consented data with documented uses, annotation and calibration, mode and language validation, model cards and release decisions. No model predictions. |
| 6 · Matching | Compare supplied melody bounds with two repeated note pairs. Compute the smallest absolute whole-semitone shift that fits both limits or abstain. | No artist corpus or validated style index. No tessitura estimates or full-song suitability claims. |
| 7 · Localization | 21 selectable navigation and home heading choices, automatic supported locale selection, Urdu and Arabic RTL, independent recording and song labels. | Remaining screen text, human language review and regional personalization. |
| 8 · Accounts | Separate opt-in account build supports registration, sign-in, explicit summary saving, history, export, withdrawal and deletion. In-tab practice remains independent. | Recovery, production identity hardening and long-term progress views. No account is required for device review. |
| 9 · Coaching | Guided repeat exercise, selectable two-second note spread, practice prompts, local comparisons and replay. | Real-world coaching review, exercises tailored to validated longitudinal evidence. |
| 10 · Social | One adult listener can respond on the same device after both parties opt in. One-hour numerical links in the separate account build support revocation. | Any remote ratings, friend graph, hosted collaborations, reporting and community moderation require separate privacy, safety and operations approval. |
| 11 · Studio | Mix an existing take with an authorized second file. Adjust gains, alignment, EQ, room reflections and speed-linked transposition. Render a local mono WAV. Preview and reset preserve the original. | No independent pitch correction, live multi-input recording or generated accompaniment. |
| 12 · Readiness | Local checks, manual CI definition, basic browser policy headers, API rate limits and private test packaging. | Hosted CI verification, independent security and WCAG review, device performance, redacted production metrics, recovery and rollback drills. |
| 13 · Beta and launch | Reproducible static ZIP, linked checklist and operating procedure. | Private hosting by the tester, physical results, participant approvals, feedback, legal review and owner go/no-go. No deployment performed. |
| 14 · Commercial expansion | Guest features remain free. Internal API prototypes only. | Product pricing decision, approved payment sandbox and merchant details, entitlements, compliance review, broader regional distribution and external API policy. No charges or subscriptions. |

## Verification record

- npm lint, typecheck, production build and static export passed. 17 Node tests and 11 Python tests passed.
- 29 Playwright checks on the production build across Chromium, WebKit and Firefox. Separate static export suite passed 12 checks. The static suite repeats a subset of production checks. No physical devices were connected.
- Docker integration checks passed with synthetic data. The UI check exercised an opt-in summary, viewing it in a second tab, revocation and account deletion. Docker test resources are disposable. Never use real account credentials here.
- `node scripts/measure.mjs` used a synthetic 30-second signal, 20 measured iterations after warmup on macOS ARM64 with Node 24.14.0. Median 54 ms, p95 56 ms for DSP alone. Browser decoding, device performance, network time and rendering are excluded.
- `npm run review:build` creates an ignored local ZIP. The reviewed archive contains 88 entries, passed ZIP integrity checks and matched the static site byte for byte. SHA-256 for this build only is `3a1c22a0141000153a1ddd3d9baff5867a018712a4e0c0bd1ed3c9334484e42c`. Rebuilds can have different hashes.

## What to return from device tests

Send the revision, platform, browser version, pass/fail rows and minimal reproduction steps from [the checklist](DEVICE_CHECKLIST.md). Leave out names, recordings, lyrics, identifiers, pitch data and credentials. Report any stuck microphone or unintended transfer immediately and suspend further invitations.
