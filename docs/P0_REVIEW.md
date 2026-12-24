# P0 review · 2026-12-24

## Acceptance
- [x] Reviewed all eight static design targets, design tokens and the seven original product documents.
- [x] Discover, Search, Studio and My DNA routes. Original art, mobile bottom navigation, tablet rail, wide desktop context panel, light and dark themes.
- [x] Live Canvas with three views, idle and reduced-motion states, countdown, 15/30/45/60-second presets, pause, stop, audio controls, retake and delete.
- [x] Local RMS, pitch summary and time plot with data table when supported. Missing data and gated features explain why results are unavailable.
- [x] Explicit sample search mode. No music, uploads, provider requests, predictions or artist comparisons.

## Checks run on macOS
- npm run lint and npm run typecheck passed. One intermediate typecheck encountered changing Next development type files during a reload. The standalone rerun passed.
- npm test passed 8/8. Synthetic DSP checks cover 65, 220, 440 and 1050 Hz within 25 cents, changing frequency with a silent gap, short input, silence, clipping and seeded noise. Contract checks cover language selection, demo filtering and disabled capabilities.
- npm run build passed. All four product routes prerendered.
- Playwright passed 8/8 in 28.6 seconds against the production build with a simulated Chromium microphone. The npm wrapper encountered sandbox restrictions on browser startup and loopback. The direct invocation was `node node_modules/@playwright/test/cli.js test` via RTK.
- Tested 320, 390, 768, 1024, 1280 and 1440 CSS px at 900 px height. No document width overflow on the four routes in dark LTR and light RTL or on the captured report. Visually inspected selected desktop, tablet and phone screenshots. Verified keyboard activation, native-script sample search and reduced motion. Axe found no violations under the selected WCAG 2.0/2.1 A and AA tags on the four default route states.
- Tested a 15-second capture through playback and worker analysis, pause/resume, Canvas changes, no POST during that flow, retake, short preview deletion, denied and missing microphone, unavailable recording API, tab interruption, navigation cleanup and delayed permission cancellation.

## Open review items
- [ ] Physical iOS Safari and Android Chrome, desktop Firefox and WebKit. Check device selection, codec timing, interruptions, playback seeking, rotation and battery use. P0 uses the browser default input.
- [ ] Screen reader and full WCAG 2.2 AA review. Complete translations, review mixed direction text, check native fonts and validate persisted preferences on devices.
- [ ] Benchmark consented annotated speech and singing by register, mode and device. Check octave errors, noisy rooms, multiple voices, playback bleed and clipping before treating estimates as validated.
- [ ] After owner review, continue P1 with recording reliability, device QA and localization. Keep integrations disabled pending separate approval, rights and validation.
