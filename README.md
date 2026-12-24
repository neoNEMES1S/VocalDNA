# VocalDNA
**Find the artist within your voice.** Local-first voice explorer. The guest MVP runs in the browser and needs no account, API keys or backend.

## Start on your Mac
Use Node 22.18+ and npm from the repository root. Development was tested with Node 24.14 and npm 11.9.

```sh
npm ci
npm run dev
```

Open [VocalDNA](http://localhost:3000) and press **Start recording** for a 30-second freestyle take. The gear opens recording options, Explore, language and theme settings. Use localhost or HTTPS. Stay on the recording tab during capture. After 15–60 seconds, review the clip and open **View report**. Shorter clips support playback. Leaving the recorder during capture cancels it. A completed take survives internal navigation until retake, deletion, reload or tab closure. Only theme and navigation language choices persist. Search accepts authorized material in a tab-only songbook. The separate demo catalogue contains no music or lyrics.

## Find a recording

On the home page, open the magnifying glass. Search the songbook locally or check **Send search text to MusicBrainz** to search real titles and artists. The latter is an opt-in [non-commercial metadata lookup](https://musicbrainz.org/doc/MusicBrainz_API/FAQ). Select a version, then use **+ Add lyrics** to supply authorized words. Reopening the same MusicBrainz recording during this home-page visit restores its words. Different versions remain separate. Clear them in **Edit lyrics** or leave the page.

The server adapter is available in `npm run dev`. Set `VD_MUSICBRAINZ=0` before starting to disable it. A private, non-commercial server build can opt in with `VD_MUSICBRAINZ=1 npm run build`. Regular production and static phone builds disable online lookup. No API key is required. This feature does not supply streaming audio, lyrics, melody references or singing-language inference.

## Sing with on-screen lyrics

Use the magnifying glass next to **+ Add lyrics** to search your tab’s songbook. Select a song or press Enter on a single match to load 30 seconds of timed lyrics starting at its first line. **Manage songbook** lets you add authorized songs.

Select **+ Add lyrics** on the home recorder. Paste original or authorized words, one line per row, confirm permission and choose **Show lyrics**. Use Previous and Next for plain text. For auto-scroll, prefix each line with its increasing time within the clip, such as `[00:05]`. The timer follows recording and pauses with it. The home recorder keeps words for retakes until you clear them, leave the page or reload. Expand **Choose lines or section** to change the duration, select lines or use your own timed sections. Adjust lyric offset to shift the highlighted line. The recorder uses supplied timestamps only. No third-party lyrics are downloaded.

## Device review and optional services

Run `npm run review:build` for the account-free package at `review-build/VocalDNA-device-review.zip`. Follow [the phone checklist](docs/DEVICE_CHECKLIST.md). Test the static export on loopback with `npx playwright test -c tests/device.config.ts`. No hosting service is provisioned.

The [isolated backend](docs/STACK.md) has separate account and queue tests. Use `sh scripts/verify-stack.sh` and `sh scripts/test-accounts.sh` with Docker running. The second test uses a loopback API and restores guest mode on exit. Do not run the different build scripts simultaneously.

See the [14-phase scorecard](docs/PHASES.md) for current features, review evidence and remaining dependencies.

## Current scope

See [implementation and open gates](docs/IMPLEMENTATION.md) for P0–P5, [local API](docs/LOCAL_API.md) for the separate FastAPI prototype, [evaluation](ml/README.md) for model restrictions and [operations](docs/OPERATIONS.md) for release checks. The historical P0 report records the first milestone.

Use **Sing a song** for the authorized prompter or the range exercise. On a valid report you can replay moments, export a pitch card or save an in-tab practice summary. The optional playback equalizer does not change the measurements.

## Verification
```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
npm audit
# In a Python 3.11 virtual environment
python -m pip install -r services/requirements.txt
python -m pytest services ml -q
```

Playwright starts a production server on 127.0.0.1:3133. Chromium uses a simulated microphone. All three engines test silent-stream recording. See [P0 review](docs/P0_REVIEW.md), [decisions](docs/DECISIONS.md) and [changes](CHANGELOG.md). Never commit recordings or keys.

## Reading order
1. AGENTS.md — durable coding instructions.
2. docs/PRD.md — complete scope and experience.
3. docs/DESIGN_SYSTEM.md + design/design-tokens.json — responsive rules, UI.
4. design/references/ — eight custom PNGs, plus reference index.
5. docs/ARCHITECTURE.md, ML_SPECIFICATION.md, API_SPECIFICATION.md — implementation and model contracts.
6. docs/PRIVACY.md — consent, licensing, security.
7. docs/ROADMAP.md — phased work and gates.

All mockup measurements, track artwork, song timing, artist examples, and scores are fictional or illustrative; no licensed music, lyrics or artist reference recordings are included. No actual AI models are trained or validated by this package. Provider availability, terms, costs and model capabilities must be verified before integration. Product/stack choices are proposals subject to review. Design takes inspiration from music discovery products without replicating their interfaces.
