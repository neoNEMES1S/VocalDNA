# Guest MVP baseline · 24 December 2026

See the [current phase scorecard](PHASES.md) for the newer phone build, account review, songbook and expanded verification.

The local guest MVP is implemented. This is a review build. No public deployment, paid infrastructure, artist dataset processing, model training or beta recruitment has taken place.

| Gate | Implemented and checked | Outstanding evidence or implementation |
|---|---|---|
| P0 | Four responsive routes, desktop sidebar, tablet rail, mobile bottom controls, themes and accessible capture | See historical P0_REVIEW.md for the original baseline |
| P1 | Three modes, default or enumerated mic, countdown, duration, interruption handling, local analysis, playback and retakes. Eight partial navigation locales and separate recording label | Physical iOS and Android, Firefox, WebKit and device-specific audio QA |
| P2 | Typed provider boundary with separate metadata, lyrics and section rights. Explicit demo search. Authorized local words, selectable lines and manual prompter. Single-process development jobs, consent and expiry. Synthetic pitch tests | Licensed provider and verified territory, production queue/storage, real-voice benchmarks. Web client deliberately stays local |
| P3 | Offline per-mode and language evaluation harness, partition and approval checks, blocked inference | Owner-approved consented multilingual data, raters, thresholds, model development, held-out validation, approved artist corpus and style index |
| P4 | Measured fingerprint, replay slider, range exercise, field-selectable PNG exports, note labels | Licensed melody data and validated recommendations. Real-device range reliability |
| P5 | Security headers, npm audit, manual CI definition, test suite and operating procedure | Complete translations and native review, physical performance and accessibility audits, production observability, legal review, owner-approved beta feedback and launch approval |
| Post-beta | Local practice prompts, optional in-tab summaries, export, deletion and comparisons | Accounts, persistent history, coaching program, moderated listener tests, duets and social features |
| Later | Playback speed and treble preview | Broader studio editing and approved accompaniment generation |

## How to review
- Choose **Sing a song**. Open **Sing with your own lyrics**, confirm authorization and enter your own words. Drag or keyboard-adjust line bounds. Move manually during capture. Words clear when capture ends. There is no inferred chorus, backing track or song timing.
- Alternatively select the 15-second range exercise. Repeat a comfortable low note and then a comfortable higher note twice each. Stop if uncomfortable. Each window requires at least 75 accepted frames, a central 80% spread within 1.5 semitones and repeats within one semitone. These are prototype heuristics.
- Open My DNA after a valid take. Replay a moment with the slider. The radial drawing uses 144 time bins of pitch relative to the median. It has no identity meaning. Download a 1080×1350 or 1080×1920 PNG with optional fields. It contains no audio or lyrics.
- Choose **Save summary in tab** to retain up to five sets of summary values separately from the active take. A retake removes the original clip. Clear summaries individually or together, or reload to discard the session. Exported files remain under user control. Playback adjustments do not alter analysis.
- Browser language can be overridden or returned to the browser default. Navigation and home headings have partial translations. Remaining copy is English. Region, artist scope and detected language are not inferred.

## Local verification
- Node 24.14.0, npm 11.9.0, Python 3.11.15. ESLint, standalone TypeScript, production Next.js 16.5.3 build and npm audit passed. npm audit reported zero vulnerabilities after upgrading Next.js.
- 11 Node tests, 11 Python tests, 11 Chromium tests passed. Browser suite ran against the production server with a simulated mic. Both export dimensions were read back from the PNG headers. Tests cover no recording POST, hidden tab and pending permission cleanup, demo isolation, playback and summary deletion.
- Checked document overflow at widths 320, 390, 768, 1024, 1280 and 1440 across default routes in dark LTR and light RTL, plus the populated report. Checked navigation selections at 320. Axe covered default route states for selected WCAG 2.0 and 2.1 A and AA rules. This does not certify conformance.
- CI is manual and has not been run on GitHub. No production deployment was tested. Test signals and generic labels are fixtures, never real user results.
