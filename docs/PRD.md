# Product requirements — v1 planning baseline
## Purpose
VocalDNA helps users explore how their voices sound, what emotions they appear to express, what impressions listeners may experience, and which artists have similar vocal style. Music-first entertainment, not clinical evaluation or celebrity identification. India-first with worldwide reach. Delight: choose a favorite song, sing 15–60s, get a meaningful result and share it. No registration for basic local analysis.

## Users and needs
- Casual music fans: discover a recognizable hook, easy recording, retakes, shareable result.
- Multilingual Indians and global listeners: songs in languages they actually enjoy, regional plus worldwide artists, culturally relevant text.
- Singers/creators/podcasters: acoustic detail, comfortable range, suitable songs and coaching.
- Later: consenting listeners, vocal coaches, collaborators. Avoid ranking human worth or judging accents.

## Journeys and requirements
| ID | Requirement | Priority |
|---|---|---|
| P01 | Discover: language-aware suggestions, search, recent preferences, clear modes | Launch core |
| P02 | Automatically suggest UI locale from browser; optional IP-country/timezone hint, first-party preference storage, user override; separate song language and artist scope | Core |
| P03 | Search artist/song/album in any supported catalogue language, native script + transliteration, filter language, artist and genre; pagination and empty/offline/provider-error states | Core, licensed provider |
| P04 | Song Studio: artwork/credits when licensed, lyrics teleprompter, recommended hook/chorus, verse/bridge jump, draggable start/end handles or accessible input, 15–60s, choose any supported section | Core, licensing gate |
| P05 | Singing, natural speaking (interesting prompts or standard passage), freestyle (sing/hum/poetry/speak); no mandatory boring paragraph | Core |
| P06 | Explicit mic start, device choice, countdown, real audio visualizer, pause where supported, stop, playback, scrub, redo, permission denied/no input/noisy/clipped feedback | Core |
| P07 | Acoustic analysis: F0 Hz mean/median, robust observed range, pitch trajectory, signal level, timbre, harmonics, spectrogram, voice quality, confidence/quality | Core |
| P08 | Estimate expressed emotion separately for speech and singing; show limitations, confidence and unavailable language/mode | Validation gate |
| P09 | Estimate listener impressions (warmth, authority, energy, intimacy, melancholy, calmness, emotional depth), clearly distinct from actual emotion or personal traits | Human-rating gate |
| P10 | Artist style comparisons: regional and international separately, select regional/global/both; evidence traits, uncertainty, abstention | Rights + validation gate |
| P11 | Unique visual fingerprint based on measured features, descriptive archetype (Storyteller, Leader, Romantic, Performer, Comforter, Midnight Soul etc.); shareable card with no recording by default | Core with real features |
| P12 | Time-aligned pitch/intensity and supported expression estimates, tap/replay moments, explain acoustic evidence | Core / validated emotion gate |
| P13 | Vocal range test (comfortable low/high notes repeated); songs suitable for vocal range/tessitura, style, genre and suggested transposition | Range core; catalog gate |
| P14 | Guest local session; opt-in account to save reports, history, preferences, export/delete | Phase 2 |
| P15 | Voice coaching, exercises, progress, comparison with own baseline, original vs user licensed performance | Phase 2 |
| P16 | Blind listener test with explicit consent, ratings, moderation, withdrawal | Phase 2 |
| P17 | Friend/duet comparisons, challenges (one song three emotions, artist-style challenge, guess my artist), voice twins only consenting style comparison, no biometric search | Phase 2 |
| P18 | Original AI accompaniment, EQ/reverb/pitch tools, music studio | Phase 3 |
| P19 | Mobile/tablet/desktop distinct layouts, light/dark, accessibility, reduced motion | Core |
| P20 | Data deletion, retention choices, consent notices, no hidden microphone or training | Core |

## Screen map
Discover > Search > Song Detail/Segment > Recording > Review/Retake > Analysis > Results > Artist Matches / Song Recommendations > Share. Alternate entry: Speaking/Freestyle. Account: history/preferences/privacy. Future: Coach, Challenges, Listener Feedback, Duet. Deep links to share card must not expose private audio.

## Localization
Target 21 locales/modes: English, Hindi, Hinglish, Punjabi, Urdu, Tamil, Telugu, Bengali, Marathi, Gujarati, Malayalam, Kannada, Spanish, Korean, Japanese, Arabic, French, Mandarin Chinese, Portuguese, German, Italian. Launch localization target English, Hindi, Hinglish, Punjabi, Urdu, Tamil, Telugu, Bengali; next remaining Indian languages; then global. Recording accepts any language, but model validation and lyric catalog availability must be separately reported. Use BCP 47 tags (Hinglish as a product preference/code-switch label, not ISO language), Unicode search, localized fonts, native scripts, RTL for Urdu/Arabic, locale formatting/plurals. Locale precedence explicit choice > stored choice > navigator.languages > coarse hint > English. Audio LID only on consent; uncertain or code-switched results permit override, never redesign mid-recording. Never presume taste by region. Examples of candidate artists (not licensed or validated): English The Weeknd/Adele/Ed Sheeran; Hindi Arijit Singh/Shreya Ghoshal/Sonu Nigam; Punjabi Diljit Dosanjh/Karan Aujla/AP Dhillon; Urdu Atif Aslam/Rahat Fateh Ali Khan; Tamil Sid Sriram/Anirudh; Telugu S. P. Charan/Geetha Madhuri; Bengali Anupam Roy/Rupankar Bagchi; Marathi Ajay Gogavale/Bela Shende; Gujarati Aditya Gadhvi/Kinjal Dave; Malayalam K. S. Chithra/Vijay Yesudas; Kannada Vijay Prakash/Raghu Dixit; Spanish Shakira/Enrique Iglesias; Korean Jung Kook/IU; Japanese Aimer/Kenshi Yonezu; Arabic Amr Diab/Nancy Ajram; French Stromae/Zaz; Mandarin Jay Chou/G.E.M.; Portuguese Anitta/Marisa Monte; German Mark Forster/LEA; Italian Andrea Bocelli/Laura Pausini. Cross-language artist matches only where comparable profiles exist.

## Music and segment UX
Search provider metadata, select track, use rights-cleared lyrics/timecodes and verified song structure if available. Recommend a chorus via provider sections, repeated licensed lyric sections, audio repetition/structure only with processing rights, and aggregate voluntary segment choices. Never falsely claim most popular. If unsupported, offer manual time/line selection with authorized lyrics or freestyle. No backing music required; optional rights-cleared backing via headphones to limit bleed. Public-domain/authorized user supplied content fallback; confirm rights and territory. No lyrics in share exports without permission. Synchronized lyric highlighting, active line, previous/next, auto-scroll toggle, adjustable text size, seek selection, recording countdown. Do not assume all tracks have lyrics or timestamps.

## Results
Measured values, model estimates and listener feedback distinct. Show measured Hz and notes (observed vs comfortable range), time series, quality, visual fingerprint generated deterministically from feature vectors. Predicted emotion with calibrated uncertainty and model/version/mode/language; no universal Hz-to-emotion mapping. Listener impression estimates only if validated. Explain style matches with nearest comparable traits, not identity or probability of being that artist. Percent only if a calibrated interpretation exists, otherwise distance/banded similarity. Distinguish singing from speech. For suitable songs show why, range, key adjustment and availability; avoid unsupported exact recommendation data. Share PNG with user choice of fields, no voice sample by default; label demo results.

## Business & success
Free: basic measurement, recording, core report and share, candidate top three matches where valid. Pro experiments ₹199–399/month India, $5–10 elsewhere for advanced insights, expanded recommendations, coaching/history/custom cards; not validated. Track consent-safe conversion landing→record→valid sample→report→share, retention, completion, quality failures, provider failures, latency, opt-out. No recording content in analytics. A/B test onboarding, not emotion labels without evaluation.
