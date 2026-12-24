# VocalDNA — agent instructions
You are building an original India-first, globally accessible, music-first voice exploration platform. Read README.md, docs/PRD.md, DESIGN_SYSTEM.md, ARCHITECTURE.md, ML_SPECIFICATION.md, API_SPECIFICATION.md, PRIVACY.md and ROADMAP.md under docs/, then design/design-tokens.json and every image in design/references/. The PNGs are visual targets, not screenshots of working software. All mock results are illustrative.

## Working rules
- Inspect existing repository, toolchain and lockfiles before changing anything. Plan incremental vertical slices; do not overwrite existing work or install dependencies blindly.
- Default stack: Next.js/TypeScript, Tailwind, accessible primitives, next-intl, FastAPI/Python, PostgreSQL/pgvector, Redis/Celery; use a modular monolith initially. Use clean provider adapters and typed contracts. Prefer browser-local analysis where appropriate.
- Build distinctly responsive layouts, not scaled desktop screenshots. Follow design tokens, use original art, large controls, live microphone-driven Canvas visualizer, reduced-motion fallback. Do not clone Spotify.
- Never fabricate audio measurements, model confidence, emotion results, licensed lyrics, section timings, artist or song similarities. Demo fixtures MUST be conspicuously labeled; real mode fails closed with explanatory unavailable states. No medical or psychological diagnoses; no inference of identity, gender, ethnicity or nationality; compare style only, not biometric identification.
- Locale inference: prefer explicit choice, then browser language/locale, optional coarse region, then fallback. Never read other sites' cookies/history; never require precise location. Keep language, region, artist preferences and recording language separate.
- Never scrape protected lyrics/streaming audio, bypass provider restrictions or use unlicensed artist training data. Feature flags and provenance gates mandatory.
- Microphone permissions on explicit action; HTTPS; stop tracks on exit; local playback and retake. No upload without clear notice/consent; no training use by default. Never commit raw voice files, secrets or private data.
- Write tests per feature (unit, contract, integration, end-to-end, accessibility, model validation). Run lint/typecheck/tests/build and record actual outcomes; do not claim tests passed unless run. Document failures and remaining dependencies.
- Use meaningful PR-sized commits; update docs, migrations, env.example, changelog and decision log when contracts change. No paid services or public launches without owner approval.
- Ask product owner only for blocking choices. For each milestone, present implementation summary, acceptance checklist, blockers and next slice.

## First milestone
Read CODEX_START_PROMPT.md. Start with P0 responsive shell and local recording vertical slice, mock routes explicitly labeled. Verify at 320/390/768/1024/1280/1440 px. Stop for review before expanding to external integrations.
