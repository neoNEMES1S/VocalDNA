# Roadmap and acceptance criteria

Use the [14-phase scorecard](PHASES.md) for the current state and the [work breakdown](REMAINING_WORK.md) for dependencies.

See [implementation status and remaining release gates](IMPLEMENTATION.md) for the current review build. The checklist below is the original acceptance baseline.
Indicative 12 weeks for a small team, not commitment; licensing/validation may extend substantially. Solo developer with Codex should iterate smaller slices. No model or provider gates waived by deadline.
| Phase | Weeks | Deliverables and exit gate |
|---|---|---|
| P0 | 1–2 | Repo, design tokens, responsive shell, route stubs with clear demo label, actual local mic and visualizer prototype; tests/build |
| P1 | 3–4 | Recording studio all modes, local quality/pitch pipeline, playback/retake, permission errors, locale resolver and multilingual foundations; physical mobile QA |
| P2 | 5–6 | Catalog/lyrics adapters, search and selection, fallback public-domain/authorized lyrics; backend jobs, DSP validated known signals, report |
| P3 | 7–8 | Research/eval speech/singing model, LID, reference rights review, style index prototype only with verified corpus; unavailable states by default |
| P4 | 9–10 | Fingerprint, timeline, song range test, share PNG, eligible recommendations, validated model modules gated |
| P5 | 11–12 | Security, localization, device tests, accessibility, observability, beta cohort and feedback; launch only passed gates |
| Post-beta | Phase 2 | Account/history, coaching, listener ratings, artist expansion, challenges, friends/duets |
| Later | Phase 3 | Original accompaniment and studio tools, broader APIs |
## Implementation checklist / definition of done
- [ ] P0: 320/390/768/1024/1280/1440px no horizontal overflow; mobile bottom nav and full-screen record; tablet two columns; desktop sidebar+detail; light/dark, RTL, readable copy, 44px touch controls.
- [ ] P0: design reference images reviewed; no cloned UI or protected artwork; visualizer driven by actual mic, reduced-motion and idle static state.
- [ ] P1: user gesture permission, denied/unavailable flows, stop tracks, countdown, duration choice, recording in iOS Safari and Android Chrome tested, playback retake, interruption errors; no upload by default.
- [ ] P1: explicit locale override retained; native script, RTL, language not assumed from region; no cross-site tracking; unsupported LID mode indicated.
- [ ] P2: search from licensed provider, native script/transliteration, no unauthorized lyrics, verified timings, draggable selection and keyboard alternatives, unavailable fallbacks; no real score for fixtures.
- [ ] P2: audio known-frequency fixtures meet documented targets, silence/clipping rejection, F0 gaps not zero, Hz and units, quality report/partial outcome; backend retry/cancel/expiry/authorization.
- [ ] P3: model cards, evaluation per modality/language, calibration, bias slices, abstention and confidence gates; no unsupported modules presented real; artist corpus permissions and human similarity validation.
- [ ] P4: measured fingerprint deterministic; report sections measured vs estimated vs perceived; regional/global scope and explainable comparisons only gated; sample range separate from comfortable range; licensed range data for song fits; share PNG no audio/lyrics by default.
- [ ] P5: privacy consent, revoke/delete tests, data-retention jobs, no raw voice in analytics/logs; API rate limits, vuln scan, CI and deployment rollback.
- [ ] P5: LCP p75 <=2.5s, visualizer capable 60 FPS, target analysis p95 <15s for 30s excluding upload; benchmark actual conditions, document misses; WCAG 2.2 AA audit incl. focus, contrast, screen reader, reduced motion.
- [ ] Launch: legal/licensing and model validation approvals, beta qualitative testing, incident runbook, explicit owner go/no-go.
## MVP fallback
Working guest acoustic analyzer, spoken/freeform/singing recording, original or authorized lyrics, real pitch chart, original fingerprint, local PNG share, language preferences. Feature gates preserve UI without presenting unvalidated emotion/artist matches as real. Research improvements are not blockers for this fallback, but fully featured public launch requires rights and validation.
