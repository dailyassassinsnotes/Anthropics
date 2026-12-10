# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/);
versions follow [Semantic Versioning](https://semver.org/lang/id/).

## Repository

### [Unreleased]
#### Added
- MIT license (`LICENSE`), the `license` field in `plugin.json`, and a license section in the README.
- New front-page `README.md` at the repository root.

#### Changed
- All documentation translated into English.
- The previous root `README.md` was merged into `Mods/GhostPrompts/README.md`, with its links updated.

## GhostPrompts (`ghost`)

### [3.0.0-rc.19] — 2026-12-10
- Release so installed copies receive, through the Ghost Update option: routing precision and the offline routing benchmark (#16), the duplicate-candidate fix for Upstream Watch (#21), and the challenge-aware verification and connector runtime-limit methods with the restricted 2captcha registry entry (#20). Details in the entries below.

### [Unreleased] — challenge-aware connectors
- Mastery Library (Claude and Codex, identical): CHALLENGE-AWARE VERIFICATION HANDOFF (explicit challenge states, stop and hand over to the authorized person, owned-app testing with official test keys; no solving, token injection, spoofing or stealth) and CONNECTOR RUNTIME LIMITS AND TASK LIFECYCLE (default-deny tool allowlists, per-call timeouts, bounded Retry-After retries, idempotency keys, concurrency and spend caps, job states, cancellation, audit).
- Router routes for challenges and batch jobs; 3 evaluation cases; router test.
- Upstream registry: 2captcha/2captcha-mcp at 877598b (v0.1.3, MIT) as defensive-only, metadata only. Excluded: the captcha tool group (on by default upstream), anti-bot bypass scraping, browser session reuse and page evaluation. Registry 58 -> 59 sources, defensive-only 10 -> 11.
### [Unreleased] — routing precision
- Advisory mastery router (native and Bridge copies, kept identical): word-boundary patterns and narrower triggers. Fixes substring matches (quickstart/chart -> art, author -> auth, upstream -> stream), generic words (payment provider, public API, database design, SEO audit, CV resume, documentation) and adds routes to existing methods for Docker/Kubernetes/Terraform/CI, games, numerical solvers and audio/video editing.
- `scripts/ghost-routing-benchmark.mjs`: 62 labelled drafts (must / must-not domains), offline, thresholds fixed before measuring (pass 95%, recall 95%, forbidden avoided 98%); run in CI and in `mastery-router.test.mjs`. main 4d17d4f: 42/62, recall 0.825, forbidden avoided 0.862. Candidate: 62/62, 1.0, 1.0. Five cases come from research/evaluation-cases.json. Routing hints stay advisory; no model calls.

### [Unreleased]
- Plain questions stay one to three plain sentences: no role, coverage list, table, format block or check section unless the draft asks for them.
- Release, push, publish and deploy steps name their exact target and stop for confirmation before a shared or default branch, a tag, a publish or an unnamed deploy target; a spec the AI writes is reviewed before building.
- Desktop Ghost control is a dropdown again (owner preference): rows Choice (resting), Ghost, Show; the Ghost and Show buttons are removed on the desktop; a terminal keeps buttons.
- A model reply with no text (the API safety filter stopping the reply) now says so and suggests rewording, instead of "the model sent an empty reply"; Ghost does not retry around the filter.
- Commands register one by one: the 3.0 skill named "ghost" owns /ghost, and that refusal no longer skips the other commands and the project tips.
- The security role line no longer names a penetration tester (security architect + defensive analyst + code reviewer): fewer false safety-filter flags on harmless drafts.
- Request preview in the Ghost pane: every model request is shown as sent (likely secrets hidden) with the system prompt; shown only, nothing waits on it.

### [3.0.0-rc.14] — Update fix
- Fixes the Update option never installing: Claude Code's `claude plugin marketplace list --json` prints flat entries (`source: "github", repo`), which the marketplace check rejected. Both the flat and the nested form are accepted; another repository, a folder source or a non-main ref is still refused.
- Tests for the real flat list.

### [3.0.0-rc.13] — stability and functional qualification candidate
- Bounded three-trial live evaluation with exact revision evidence, criterion-level verdicts, request budgets and redacted incomplete reports. No live model run is asserted.
- Twelve Prompt Studio optimization profiles, original/optimized comparison, bounded in-tab history and restore/clear.
- Activity pagination and duration/time sorting, redacted configuration export, and six-viewport browser qualification. Full gateway and visual parity remain incomplete.

### [3.0.0-rc.12] — unified qualification candidate
- Combines the management interaction refinements and intelligence changes from PRs #12 and #14. Retains 50 upstream source entries and independent Ghost runtime.
- Consolidates overlapping evaluation skills; both plugin packages now have 48 entry points. Adds skill structure, size and overlap screening before compilation, concise goal/SOP briefs, context and private artifact methods.
- Adds structured activity filters and opt-in local auto-refresh; clears temporary drawer key input synchronously.
- Candidate only. Live evaluation, native desktop update, and comprehensive reference parity remain separate qualification gates.

### [3.0.0-rc.9] — qualification candidate
- Refines management panels against the user's comparison screenshots with functional provider drawer, compact account and OAuth controls, quota filtering, log export and grouped model inventory.

### [3.0.0-rc.8] — qualification candidate
- Aligns the original Ghost management interface to the supplied console screenshots, including dedicated Prompt Studio, split matrix login, compact collapsible sidebar and functional filter tabs.
- Preserves existing provider routes, local authentication, redacted configuration, and Codex editor sessions. No pixel-identical claim.

### [3.0.0-rc.7] — qualification candidate
- Adds an original routed dark/light management workspace, optional local login, process-local API settings and sanitized rewrite activity.
- Exposes real account and packaged skill status without importing third-party credentials or fabricating quota/model data.

### [3.0.0-rc.6] — qualification candidate
- Adds an original provider management dashboard, explicit account and API verification states, native Claude login status, and status refresh controls.
- Preserves shared skills, authorization boundaries, draft editor and existing two-provider collaboration. Native Claude subscription is not an external API route.

### [3.0.0-rc.5] — qualification candidate
- Adds seven original specialist workflows with concrete contracts, examples and acceptance tests across all hosts.
- Inventories candidate instructions from 11 repositories, groups exact duplicates and maps 19 reviewed excerpts to local skills; remaining candidates are not claimed implemented.
- Adds seven evaluation fixtures, parity and coverage checks; no live benchmark claim.

### [3.0.0-rc.4] — qualification candidate
- Adds five original local practical prompt patterns with examples and evaluation fixtures across all hosts.
- Verifies Bridge rewrite with no research registry, and checks both native packages for parity and external research URL exclusion.
- Removes external website URLs from the current product research summary (history unchanged); monitoring registry retained.
- Representative public-source review only; no full-catalog or live benchmark claim.

### [3.0.0-rc.3] — qualification candidate
- Adds six original shared specialist tracks and six evaluation cases; expands upstream monitoring to 19 GitHub sources.
- Preserves Claude request preview and dropdown updates, native commands, Codex editor and provider authentication.
- No live benchmark or stable release claim.

### [3.0.0-rc.2] — qualification candidate
- Adds original native Codex composer icon metadata and a supported external-editor handoff with Ghost, Save and Cancel; never auto-submits.
- Adds per-editor loopback session authorization and file preservation tests. Desktop pre-submit toolbar remains unsupported; use the companion or plugin picker.

### [3.0.0-rc.1] — qualification candidate
- Packages identical 16 skill entry points in both native plugins and moves the full delivery contract to the shared library.
- Adds native runtime/install and Chromium/security qualification, local opt-in live tests, credential-output validation and clearer provider controls.
- Stable release remains gated on live authentication, desktop QA, quality benchmarks and review.

### [3.0.0-beta.3] — unreleased
- Adds seven original adaptive mastery tracks across native, Bridge and portable skills; expands project installer checks.
- Adds 14-source review registry and defensive-only boundaries; introduces versioned evaluation fixtures (live model evaluation not run).
- Preserves existing provider authentication and native button behavior.

### [3.0.0-beta.2] — unreleased
- Adds official Claude API model-access verification in Ghost Bridge.
- Adds native Claude Code interactive login/status/logout/project launcher without accessing subscription credentials, plus mock tests and documentation.

### [3.0.0-beta.1] — unreleased
- Adds local official Sign in with ChatGPT, verified identity, model catalog, streamed plan inference and explicit account selection.
- Adds a project-local skill installer for Codex and Claude Code; no credential copying or overwriting.
- Native host and real account runtime tests remain required.

### [3.0.0-alpha.1] — unreleased
- Original multidisciplinary Ghost mastery library, injected into native rewrites.
- Replaces the desktop dropdown with a direct Ghost button and separate Show control; updates native regression tests.
- Separate portable Codex/ChatGPT skills and repo marketplace; reference provenance and authorization design.
- Adds a local one-button Ghost Bridge with explicit API-key provider selection, opt-in fallback and review, plus mocked tests.
- Adds static parity and metadata checks. Cross-provider login and native Codex composer button remain unimplemented.

### [2.5.3] — 2026-12-02
#### Changed
- Ghost's core prompt specification now requires end-to-end implementation and verification for build, create, repair and modification tasks; it rejects plan-only or first-render-as-done outcomes.
- Added conditional physics/numerics, rendering, camera/input, integration and performance acceptance tracks for simulations, interactive 3D, games and scientific visualization.
- Preserved Ghost's strict `<questions>`, `<prompt>`, and `<notes>` output protocol and its existing safety rules.

### [2.5.1] — 2026-11-27
#### Changed
- Versions 2.0 to 2.5.1 in one update; see the "New in" sections of `Mods/GhostPrompts/README.md`.
- Project tips run right to left in the pill as a seamless marquee, with gold glints moving left to right; reduced motion shows the first tip still.
- The band row is the ghost, the pill, then a dropdown (Ghost / Show) directly right of the pill, with no caption; a Stop button stands in its place while Ghost works.
- The percentage counts 1% at a time as native text, so nothing reloads between the press and 100%.
#### Added
- AI project tips, the Ghost Crew pane (`/ghost-crew`), role characters, `/ghost-tips on|off`.

### [1.1.0] — 2026-11-26
#### Changed
- New look: an animated vector ghost beside a gold Ghost button, and a gold hologram-grain effect while Ghost works (desktop). Animations are CSS-only and stop under reduced motion.
- No emoji anywhere in the interface or command output.

### [1.0.1] — 2026-11-26
#### Fixed
- The Ghost button exceeded the 10-second per-hook limit while the model was working. The long
  work of the button and the pane field now runs in its own `ui.press` / `ui.input` hooks.
- Tests build the fake API key example at runtime, so there is no key-shaped string in the repository.

### [1.0.0] — 2026-11-25
#### Added
- First release: button above the prompt box, `/ghost`, `/prompt-master`, `/ghost-undo`, Ghost pane.
- Max. 3 clarifying questions, automatic expert-role selection, placeholders for missing information.
- Secret hiding before the model call, Undo / Use improved, a guard so Ghost commands are never
  sent to the model as a normal prompt.
