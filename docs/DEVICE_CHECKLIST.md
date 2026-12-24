# Private phone review

Use the included site/ folder as a static root at a private, trusted HTTPS origin. The build uses absolute asset paths. Keep folder indexes and the _next folder. Serve HTML, JSON, plain text and JavaScript with their proper media types. Use a directory-aware host without a catch-all SPA rewrite. Keep the checklist and revision outside the served directory. Do not serve the entire repository. Do not bypass browser certificate warnings. The build needs no API, cross-origin access, keys, database or account. Restrict access to approved testers. Do not upload samples or invite anyone without approval.

Set these response headers on the host, including for the Studio route.

```
Permissions-Policy: microphone=(self), camera=(), geolocation=()
Referrer-Policy: no-referrer
X-Content-Type-Options: nosniff
Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; media-src 'self' blob:; worker-src 'self' blob:
```

## Record a result for each phone

Revision ____    Device model ____    OS ____    Browser version ____    Date ____

Use your own voice in a quiet place. Stop if uncomfortable. Share only pass/fail, brief steps to reproduce and timing. No recordings, wording of lyrics, personal identifiers, screenshots with private content or device IDs.

| Check | iPhone Safari | Android Chrome |
|---|---|---|
| Open / and /studio/ over HTTPS. No initial microphone permission. | Pending | Pending |
| Check Start recording and privacy fit without scrolling. Record a 30-second take from home and retake in place. Open Studio via the gear. | Pending | Pending |
| Check local songbook search and a named section, line range, offset and duration on home. Static review excludes MusicBrainz. | Pending | Pending |
| Add authorized words on home. Check manual line changes and text size. Try timestamped lines, pause and resume, then retake and clear lyrics. | Pending | Pending |
| Deny microphone, check the error, then allow it explicitly and retry. | Pending | Pending |
| Choose input if available. Verify countdown and that a live level changes with sound. | Pending | Pending |
| Test 15 and 60 seconds. Verify pause, resume, elapsed time, stop, playback, seeking and retake. | Pending | Pending |
| Try speech, singing, freestyle, a short preview and a quiet take. Verify explanations if pitch is unavailable. | Pending | Pending |
| Test in portrait, landscape, with enlarged text, VoiceOver or TalkBack, and reduced motion. | Pending | Pending |
| Switch tabs, lock the phone, disconnect the headset or leave Studio. Confirm the microphone stops and no take appears after cancellation. | Pending | Pending |
| Add an authorized song with your own timings. With headphones, verify optional backing, start and end selection, pause and manual line control. | Pending | Pending |
| Review a valid take, seek the graph, inspect the data tables and export both PNG sizes. Verify no voice or lyrics in either image. | Pending | Pending |
| Remove the song, take and summaries. Reload. Confirm no recording, history or lyrics remain and no audio was sent over the network. | Pending | Pending |

Mark unsupported capabilities separately. Any stuck microphone, unintended transmission, lost completed take during internal navigation or inaccessible primary control blocks approval. Remove the hosted build after testing. Delete any downloaded cards or summaries locally when finished.
