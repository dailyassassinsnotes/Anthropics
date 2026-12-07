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

## RC.12 consolidated functional qualification

Reference: Management Center commit d4c948e95278cd73f8b9f9a1d949bb43f90cdd3d. PR #12 management interaction changes and PR #14 intelligence changes are combined in the development branch; approval is still required before publication.

| Area | Implemented scope | Remaining qualification |
|---|---|---|
| Local management auth, sidebar, themes | Loopback login/lock, route navigation, theme, reference sidebar SVGs | Exact reference visual comparison in all five requested viewports, keyboard/touch and human review |
| Provider configuration | Native provider drawer, official API keys and model IDs, read-only model catalog, separate native account status | Other gateway providers and multiple key pools are not implemented; no credential import or subscription proxy |
| Routing | Explicit primary, authorized fallback and cross-provider review | No gateway protocol translation, arbitrary proxy requests or round-robin |
| Logs | Sanitized process-local events, outcome/provider/route/text filters, filtered export, reset, auto-refresh and clear | Raw HTTP request/error files and gateway logging are not equivalent to Ghost rewrite metadata |
| Quota | Reported official rate headers and timestamps | No fabricated subscription balances; verify live responses with approved accounts |
| Config and model management | Process-local API configuration, read-only source, model catalog | Persistent proxy YAML, custom gateway transformations and model alias policies not implemented |
| Prompt Studio | One-click local rewrite, review and undo, explicit consent | Full profile, history, attachment, collection and live quality matrix remains pending |
| Skills | Canonical evaluation skill, synchronized packages, structural and overlap gate, local focused mastery | Lexical screening cannot certify semantic uniqueness; trigger accuracy and comparative live evaluation require evidence |
| Release | Version synchronized; regression CI and native/browser qualification on exact commit | Real Windows installation/update, rollback, signed-in subscription workflows, approved live APIs, repeated full benchmarks, full visual and functional parity |

Stable is a release decision, not a version rename. Required gates are separate; a green automated CI does not establish live model quality or full functional parity. The main branch must remain unchanged until review and explicit approval.

## Multi-trial model evaluation hardening

The bounded comparison harness supports GHOST_EVAL_TRIALS=3 and GHOST_EVAL_MAX_REQUESTS=45 (at most five cases per run; 3 calls per case per trial). The default remains a one-trial screening gate, not stable qualification. Three-trial runs require distinct clean Git checkouts; report exact revisions, model/judge identifiers, per-criterion verdicts, alternating order, character lengths, latency and attempted request counts. Failures produce redacted incomplete evidence and a nonzero exit; no credentials or raw outputs are persisted. Run separate batches until every fixture has been tested with each authorized provider; no live calls were made by adding this harness. Actual downstream deliverable execution and reviewer evidence remain separate gates.

## Follow-up candidate functional coverage

Implemented twelve Prompt Studio profiles, in-tab comparison and bounded session history, activity pagination/order and redacted configuration export. Browser regression fixtures exercise profile, comparison, restore/undo/clear, log pagination and sorting, and six viewport sizes. These are local independent equivalents, not claims of gateway protocol parity. Remaining features include attachment/collection support, full visual reference comparison, gateway-specific model alias and multi-credential policies, and live provider/native Windows evidence. Keep Stable blocked until required evidence is reviewed.
