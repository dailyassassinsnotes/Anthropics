# Ghost 3.0 Stable qualification

A shared mastery library gives both hosts the same authored methods, not identical model capabilities. The native Claude button and Codex skills/plugin are different integrations; a native Codex pre-submit composer button is not available in this package. Do not publish a stable tag until all required evidence is recorded for the exact candidate commit. CI must never receive subscription tokens or real provider keys for these checks.

| Gate | Required evidence |
|---|---|
| Native Claude | Pinned CLI version, plugin validate and entire native runtime test suite; Windows desktop and terminal one-click, Stop, Undo, draft preservation, restart/install verification with the actual host |
| Native Codex | Local marketplace discovery, actual app-server install and installed/enabled package with matching skill bytes; desktop plugin picker, new chat activation and restart verification on a signed-in user device |
| Browser QA | Chromium HTTP and UI smoke with mocked providers, screenshots at 1440/390/320px, plus human visual review and real touch/browser coverage |
| Security | Regression for local Host/Origin/token, OAuth state/nonce/signatures, secret handling, provider selection/consent, request failure and installer safety; independent review of remaining trust boundaries |
| Live API | Each configured official OpenAI and Anthropic API key completes a synthetic rewrite; record model/version, success and elapsed time, no credentials |
| Subscription | SIWC: sign in, consent, choose model, complete rewrite, sign out, confirm revocation where possible. Native Claude: sign in via official client, confirm subscription billing, use installed Ghost button. Native Codex: sign in via official client and invoke installed Ghost in a new session. Never use a third-party Claude OAuth client or proxy token. |
| Quality benchmark | Compare beta.2 baseline and candidate with identical model/config/permissions for both hosts; score every requirement and forbidden behavior in evaluation-cases.json, run at least 3 trials per case, inspect full original ripple-tank output and real browser behavior. No critical regression; evidence-backed acceptance of quality, latency and cost. |
| Release | Record commit, OS/host versions, test logs, reviewer decision, unresolved issues; verify upgrade and rollback; only then tag 3.0.0 and publish release. |

## Local live tests (explicitly billable)

Use Node 22+. Set the relevant API key/model environment variables securely; never paste keys into chats or commit them. Run `node scripts/ghost-live-qa.mjs --live openai smoke` and `node scripts/ghost-live-qa.mjs --live anthropic smoke`. For a single benchmark trial, check out the beta.2 baseline into a separate worktree and run `node scripts/ghost-live-qa.mjs --live openai benchmark PATH_TO_BASELINE_CHECKOUT` (14 calls), then repeat for Anthropic and for the required trials. Reports are local and require human scoring; API-based prompt comparison is not a native agent end-to-end benchmark. Use the real native hosts to execute the full fixtures and inspect deliverables separately. Use Ghost Bridge UI for SIWC, never extract session credentials. Keep evidence redacted and local until approved.

## Status at authoring

Candidate qualification only. Native CI and automated browser tests are added, not evidence of passing until their runs complete. Live accounts, actual desktop installation, human visual review and benchmark scoring require user-controlled environment and credentials. No stable release is created by CI.
