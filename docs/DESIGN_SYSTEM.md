# Design system
Original music-first identity, Spotify-inspired *energy and discovery*, not identical interface. Midnight surfaces, funky soft lavender/peach/mint/yellow/pink, huge expressive icons, playful typography, rich abstract cover patterns, organic gradients, audio-reactive visuals. Primary mark: radial audio orbit with three small bars; wordmark VocalDNA. No artist photos unless licensed. Style: midnight #171522, raised #242132, text #F7F3FF; pastel accents with dark ink #211733. Optional light theme #F8F5FF, white surfaces, dark text. design/design-tokens.json defines actual tokens. Space Grotesk headings and Plus Jakarta Sans body, Noto fallbacks for Indic/RTL; host fonts appropriately. 
## Responsive composition
320–639: 16px gutters, sticky bottom nav (Discover/Search/Record/My DNA), safe area, one column and horizontal carousel where appropriate; hero 36px; studio full-screen, large bottom record button; results stacked, charts horizontal scroll only if unavoidable with text alternative. 640–1023: 24px gutters, 2-column grid, collapsible rail or bottom nav, lyrics & waveform split when space. 1024–1439: 220px sidebar, main scroll area, collapsible right context panel; persistent nav and keyboard controls. >=1440: 3-column/sidebar/workspace/right profile, 32px gutters, max content 1600px. Avoid fixed pixel screenshots, use container queries for inner cards and grid minmax. RTL mirror layout/navigation except waveform time left-to-right where clear; no trigger overlap. 
## Component spec
| Component | Behavior/state |
|---|---|
| Nav rail / bottom nav | current route highlighted; icon+label, 44px min target; mobile safe-area |
| Hero | large clear headline, original abstract orbit art, one primary CTA; static reduced motion |
| Song card | original placeholder/authorized cover with title, artist, language, accessible action; loading skeleton/error |
| Search | full-width label+search, debounce, chips, keyboard suggestions, native/transliterated query; empty/loading/unavailable |
| Mode tiles | oversized music, mic, freestyle icons with concise text; distinct colors, not color-only |
| Studio | track metadata, segment handles + start/end input, section buttons, lyric pane, timer, mic level, permission errors; countdown, recording, review, retake |
| Visualizer | Canvas 2D or WebGL; DNA Orbit, Fluid Waves, Spectrum selectable; real FFT/PCM, idle static, reduced motion, adaptive FPS, pause when hidden, aria-live text status only |
| Record controls | large circular record/stop, timer, accessible state name; no surprise start; playback slider, delete, retry |
| Report | animated reveal optional, orbit and actual Hz, measured fact cards, confidence/quality notes, pitch chart accessible table, timeline clickable playback |
| Emotion and perception | distinct headings, status, calibrated probabilities/intervals where supported; no arbitrary scores; uncertainty and model version |
| Artist matches | regional/global tabs, explanatory features, licensed images or abstract placeholder; unavailable state |
| Song fits | range/genre/tessitura/transpose rationale + rights; no fabricated percentages |
| Share card | 1080x1350 and 1080x1920 options, selected fields, share/download, label demo, exclude audio |
| Consent dialogs | plain language, separate opt-ins, keyboard focus/dialog semantics, never preselect training |
## Motion and accessibility
150ms controls, 240ms transitions, 500ms reveal; avoid flash, support prefers-reduced-motion and manual pause, contrast AA (validate actual combinations); text not solely color, focus rings, visible labels, semantics, screen reader live regions limited to important changes, proper keyboard range controls, large targets, input zoom-safe text. No unnecessary decorative copy. Good battery/perf and screen-reader alternatives to visuals.
## References
All eight PNGs in design/references are custom static rendered mockups with original abstract artwork and sample data. They demonstrate layout, visual hierarchy and component states, not actual functionality. See design/references/README.md for mapping and dimensions. 
