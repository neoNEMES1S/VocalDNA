<div align="center">

# VocalDNA

**Sing a line. See your pitch. Hear it back.**

A browser-based voice practice studio. Start with a 30-second take, follow your own lyrics, and explore the sound of your voice.

[![Node 22.18 or newer](https://img.shields.io/badge/Node-22.18%2B-bba5f5?style=flat-square)](#quick-start)
[![Guest mode runs locally](https://img.shields.io/badge/Guest_mode-local_audio-9bdfc5?style=flat-square)](#where-your-data-goes)
[![Project status prototype](https://img.shields.io/badge/Status-prototype-f2b5d4?style=flat-square)](docs/PHASES.md)

[Run locally](#quick-start) · [Try a practice session](#try-a-practice-session) · [Privacy](#where-your-data-goes) · [Developer guide](#developer-guide)

<a href="#quick-start"><img src="docs/showcase/home.png" width="30%" alt="Home recorder with a pink Start recording button under a circular waveform"></a>
<a href="#try-a-practice-session"><img src="docs/showcase/sing.png" width="30%" alt="Live prompter with the current lyric highlighted and pause and stop controls"></a>
<a href="docs/showcase/wide.png"><img src="docs/showcase/report.png" width="30%" alt="Mobile acoustic report for a simulated microphone take"></a>

*Select a screen to get started, try the lyric prompter, or open the desktop charts.*<br>
*Captured in the app with a simulated microphone. The measurements describe a test signal.*

</div>

## Quick start

Install [Node.js](https://nodejs.org/) 22.18 or newer and Git. The guest recorder needs no account, API keys, Docker, or Python.

```sh
git clone https://github.com/neoNEMES1S/VocalDNA.git
cd VocalDNA
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000), choose **Start recording**, and allow microphone access. After the three-second countdown, sing or hum comfortably. Stay on the tab. Record for at least 15 seconds to get a report. Shorter takes still support playback.

> [!TIP]
> The gear opens Studio, language and theme settings. Use localhost on your computer or trusted HTTPS on a phone. [Phone setup and checklist](docs/DEVICE_CHECKLIST.md)

## Try a practice session

Expand a guide below. Each exercise works without a music subscription.

<details>
<summary><strong>01 · Follow a lyric, one line at a time</strong></summary>

Choose **+ Add lyrics**. Try these original practice lines or use words you have permission to display. Copy the block, confirm permission and select **Show lyrics**.

```text
[00:00] The rain has gone
[00:04] I hear the city waking
[00:08] A window fills with gold
[00:12] The morning finds its feet
```

Open **Choose lines or section** and select 15 seconds. Start recording. Pause once and watch the words pause with you. Adjust the offset before your next take if the words appear too early or late.

Plain text works too. Use **Previous** and **Next** to follow your own pace.

</details>

<details>
<summary><strong>02 · Find a song and rehearse a section</strong></summary>

Open the magnifying glass. **Manage songbook** adds authorized songs, timed lines, sections and optional backing audio to this tab. Pick a song to preview its words. Choose a section or set the first line, last line and duration.

For real recording titles, opt into **Send search text to MusicBrainz** in development. Search by title or artist and choose the right version. MusicBrainz supplies metadata only. Add your own authorized lyrics once and the same recording will reopen them during this visit to the recorder. **Edit lyrics** lets you clear them.

</details>

<details>
<summary><strong>03 · Read the pitch chart and replay a moment</strong></summary>

Choose **View report** after a take. Move the replay slider to an interesting change and choose **Play from here**. Gaps indicate frames where the app could not estimate pitch reliably. Try another take in a quieter room if you see many gaps.

[![Desktop pitch and spectrum charts from a simulated microphone](docs/showcase/wide.png)](docs/showcase/wide.png)

Export a pitch card as a PNG or save a practice summary for this tab. The observed range describes the clip. It cannot establish your full singing range, identity, health, or ability.

</details>

## Where your data goes

```mermaid
flowchart LR
  subgraph Browser["Guest session in your browser"]
    A["Microphone"] --> B["Local take"]
    B --> C["Playback"]
    B --> D["Pitch and spectrum"]
    D --> E["Report"]
    L["Your lyrics"] --> P["On-screen prompts"]
  end
  E -->|You choose| F["PNG download"]
  Q["Search text"] -.->|Opt in| G["Next.js search API"]
  G --> H["MusicBrainz metadata"]
  style B fill:#f2b5d4,color:#191627
  style E fill:#bba5f5,color:#191627
  style P fill:#9bdfc5,color:#191627
```

- Recording starts only after your action. Leaving the recorder during capture cancels it. A completed take stays in memory until retake, deletion, reload or tab closure.
- The guest analysis runs in the browser. The search adapter receives search text only. It keeps up to 64 entries in server memory, reusable for five minutes. [Privacy details](docs/PRIVACY.md)
- The bundled demo catalogue contains illustrative titles. There is no automatic download of commercial lyrics, streaming audio or artist reference recordings.

## Developer guide

<details>
<summary><strong>Application structure and optional services</strong></summary>

| Area | Implementation | Explore |
| --- | --- | --- |
| Recorder and prompter | Next.js, React, TypeScript, Canvas | [Components](apps/web/components) |
| Local measurements | Web Audio, workers, pitch and spectrum analysis | [Audio code](apps/web/audio) |
| Recording search | Opt-in MusicBrainz adapter | [API contract](docs/API_SPECIFICATION.md) |
| Optional services | FastAPI, PostgreSQL, pgvector, Redis, Celery | [Stack guide](docs/STACK.md) |

The server adapter is available in `npm run dev`. Set `VD_MUSICBRAINZ=0` before starting to disable it. A private, non-commercial server build can opt in with `VD_MUSICBRAINZ=1 npm run build`. Regular production and static phone builds disable online lookup. No API key is required. This feature does not supply streaming audio, lyrics, melody references or singing-language inference. See [MusicBrainz usage terms](https://musicbrainz.org/doc/MusicBrainz_API/FAQ) before deployment.

Run `npm run review:build` for the account-free package at `review-build/VocalDNA-device-review.zip`. Follow [the phone checklist](docs/DEVICE_CHECKLIST.md). Test the static export on loopback with `npx playwright test -c tests/device.config.ts`. No hosting service is provisioned.

The [isolated backend](docs/STACK.md) has separate account and queue tests. Use `sh scripts/verify-stack.sh` and `sh scripts/test-accounts.sh` with Docker running. The second test uses a loopback API and restores guest mode on exit. Do not run the different build scripts simultaneously.

</details>

<details>
<summary><strong>Run checks and browser tests</strong></summary>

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

</details>

### Project map

[Feature scorecard](docs/PHASES.md) · [Architecture](docs/ARCHITECTURE.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Evaluation](ml/README.md) · [Release checks](docs/OPERATIONS.md) · [Roadmap](docs/ROADMAP.md)

The [design references](design/references) show early concepts. Their example scores, artwork and artist matches are illustrative. No trained artist-matching model is included.

**Reporting an issue?** Include your browser, device and steps to reproduce. Leave out voice recordings, private lyrics, tokens and identifying screenshots.
