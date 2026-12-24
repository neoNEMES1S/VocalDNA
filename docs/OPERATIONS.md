# Local review and release gates

Use the README checks with a clean checkout. The manual GitHub Actions workflow runs the same production checks when an owner initiates it. No automatic rollout, paid resources or beta invitations are configured. Do not publish the prototype until the owner approves legal, performance, accessibility and device evidence.

## Review procedure
1. Use HTTPS or localhost. Verify a new tab never requests the microphone. Deny, allow, disconnect, interrupt, pause, resume, stop and retake on Safari iOS, Chrome Android and the supported desktop browsers. Verify the browser microphone indicator goes off. Check seeking, gap handling, 15 and 60 second boundaries and language changes.
2. Review layouts at all six widths and 200% zoom with system motion reduction and screen readers. Check focus, contrast, mixed direction scripts and text resizing. Ask native speakers to review navigation and translate remaining English content.
3. Benchmark cold and warm navigation and 30-second analysis across the actual device mix. Record aggregate latency, frame rate, missingness and pass counts only. Never include audio, lyrics, tokens, device names, or pitch traces in diagnostics. Use the roadmap targets. Synthetic test performance is insufficient for sign-off.
4. For an approved beta, recruit consenting adults separately. Ask whether capture worked, whether the report was understandable, and where a retake felt confusing. Offer withdrawal and never request clips in tickets. No automatic feedback transmission.
5. Before release, verify rights per territory, age rules, retention and consent notices, model card sign-off, vulnerability scans, capacity limits and a recovery rehearsal. Require explicit owner go/no-go.

## Incident response
Stop affected capture or analysis, disable affected integrations, suspend distribution and notify the owner. Preserve redacted timestamps, revision and failure counts only. In this prototype closing a tab discards its session. Stopping the development API clears all in-memory sessions. Revoke affected credentials through the provider and assess reporting obligations with counsel. To roll back, build the last approved commit in a separate clean checkout, repeat smoke and privacy checks, and obtain authorization before restoring service. Record cause, containment, affected versions and regression tests.
