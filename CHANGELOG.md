# Changelog

## Song search and lyric clips
- Added opt-in MusicBrainz recording search for private non-commercial development, with cancellation, busy handling and bounded caching.
- Added automatic restoration of supplied words by recording ID, custom ranges, section selection, lyric offset and a microphone visualization during singing.

## Recorder-first home
- Search the tab’s songbook from home and load a timed lyric excerpt.
- Added local lyric previews, adjustable text, manual line changes and optional timestamp sync on home.
- Start a private freestyle take directly on the home page. The gear opens settings and links to Studio and Discover.

## 2026-12-24 · Guest MVP
- Added consent-scoped development jobs, catalogue rights checks and an offline validation harness.
- Added guided range exercises, fingerprint cards, PNG export, playback controls and opt-in local comparisons.
- Updated Next.js, added browser policy headers and manual CI. See [current review](docs/IMPLEMENTATION.md).

## 2026-12-24 · P0 review build
- Added the responsive VocalDNA shell and local guest journey, including creative prompts and opt-in demo search.
- Added microphone-driven visualization, ephemeral playback and browser-local pitch and quality analysis.
- Added automated unit, contract, accessibility and Chromium integration checks. See [P0 review](docs/P0_REVIEW.md) for coverage and limitations.

## Studio and localization
- Added microphone selection, recording language labels, eight navigation language choices and manual selection of authorized lines for singing. No provider or microphone permission is needed to edit text.
- Verified locale persistence and prompter controls with Chromium, plus line bounds and authorization with unit tests. Device QA is pending.

## Private device review
- Added the authorized local songbook, supplied timings and backing, guided range comparison, spectral analysis, two-track WAV mixer, coaching and opt-in same-device feedback.
- Added 21 partial navigation locales, Firefox and WebKit projects, a static tester build and a phone checklist.
- Added a separate Docker review service for account history, revocable links, migrations and queued analysis. See [status and limits](docs/PHASES.md).
