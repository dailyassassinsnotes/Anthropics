# Reference research and review policy

Ghost is independently authored. `upstream.json` pins 14 repositories for metadata monitoring. For the six newly supplied productivity/design/knowledge sources, reviewed README, file trees and representative skill sections; this is not a full source audit. For the four defensive-only sources, reviewed repository descriptions/README excerpts, not operational bypass implementations. CLIProxyAPI provider separation was reviewed previously; current HEAD is a monitoring baseline, not a new full audit. No upstream code, assets, benchmarks or prompt text are bundled. License and attribution must be checked before any future reuse; no blanket license assumption applies. The attached purported system-prompt excerpt was treated as unverified external material; its text is not stored in Ghost. The linked X post could not be independently retrieved.

## Review process

The scheduled workflow compares pinned commits daily and opens or updates a review issue. It reads revision metadata, not executable code. Do not automatically execute upstream content, advance pins, copy external prompts, remove safeguards or merge unreviewed changes. For benign candidates, author an original adaptation, add regression and behavioral evaluation cases, review security and licensing, and merge only after checks and approval. For defensive-only sources, limit review to safe robustness and provenance implications.

Read-only local check: `python3 scripts/watch-ghost-upstreams.py`.

## RC.3 research extension

Registry now tracks 19 GitHub repositories (seven defensive-only). See [product research](product-research.md) for review scope, public product references and limitations. Website references are reviewed manually; the scheduled metadata watcher checks GitHub revisions only. No external content is automatically imported.

## RC.4 runtime independence

`upstream.json` is a development-only monitoring registry, not a source of prompt text. The watcher and registry consistency checks use it; the Claude, Codex and Bridge rewrite paths use packaged local skills. The product research summary omits external website URLs by maintainer preference. A standalone Bridge test verifies the local library works with a mocked model provider even when the entire research directory is absent. Real inference still requires authorized model access.

## RC.5 capability coverage

The development-only capability inventory groups exact duplicate blobs and labels each candidate pending or excerpt-reviewed. The adaptation ledger links only reviewed excerpts to original local skills; it does not imply every source file was read or reproduced. The 11 inventoried repositories contain 2,319 candidate Markdown paths and 2,142 distinct blobs counted per repository; 19 excerpts were reviewed in this pass. Seven defensive-only sources and the provider-reference source have no new prompt-body review in this inventory. The inventory uses a limited filename/path filter, not a claim of exhaustive discovery. Pending items require individual review, scope and license checks before adaptation. No upstream content runs in Ghost and no source links are inserted in ordinary optimized prompts. Live benchmark and release qualification remain separate.

## Upstream intelligence candidate (unreleased)

See `upstream-delta-audit.json` for the eleven-repository snapshot, partial review boundaries, observed licenses and original local adaptations. Five existing skill entry points were strengthened and five mastery sections synchronized into Claude, Codex and Bridge. No new reviewed pins were advanced because the full differences were not reviewed. The runtime never reads this audit or needs upstream access.

The scheduled candidate workflow collects strictly bounded compare metadata for the approved registry, classifies proposed local review targets, validates the candidate schema, and runs static parity and Bridge regression tests before creating an immutable, content-addressed draft pull request. It never executes or copies upstream contents, writes to main, updates reviewed pins, or merges. New or unknown capabilities require original human-reviewed implementation; an automated candidate is not an adapted skill. GitHub must permit Actions to create PRs. The existing read-only watcher remains available locally. Live prompt quality remains unverified.

## Static compiler and bounded capability intelligence (unreleased)

Three additional independently authored capabilities are compiled into both native packages and the shared mastery library, with provenance in `compiled-capabilities.json`. The local rule catalog defines reviewed methods. Future scheduled scans inspect added lines only in exact allowed paths at pinned observed revisions, check repository license at that revision, and emit an inert plan with a patch digest. The compiler independently rechecks the evidence, writes only local authored skill templates and synchronizes both packages and native mastery. Unknown, mixed-license, defensive-only, divergent, truncated or unmatched changes remain review candidates; no arbitrary model or upstream instructions are installed. This is bounded rule-driven authoring, not universal semantic research or arbitrary AI-generated skills. No upstream code is executed. No reviewed pins advance automatically. The workflow runs parity and mock tests before draft publication; it never merges. The local router supplies domain hints to native Claude and Bridge; Codex uses bundled guidance; the model may select other relevant tracks. Full mastery remains available to prevent loss of cross-domain requirements. Live quality must be evaluated separately.

## Live evaluation and reference icon audit

`scripts/ghost-live-evaluation.mjs` compares actual Bridge rewrite engines from a trusted baseline checkout and candidate checkout on explicit synthetic fixture IDs. It uses the same configured model for both, a blinded criterion judge, at most five cases and three requests per case, and records criterion counts rather than arbitrary scores. Set GHOST_EVAL_CONFIRM=1, GHOST_EVAL_PROVIDER, GHOST_EVAL_MODEL, the approved API key and optionally GHOST_EVAL_JUDGE_MODEL, then run `node scripts/ghost-live-evaluation.mjs BASELINE_CHECKOUT OUTPUT_JSON versioned-source isolated-browser`. It refuses unapproved invocation. Live evaluation is not automatically billed or treated as passed when credentials are missing. The result is model-based evidence, not end-to-end task proof. Regression CI tests the evaluator with fixtures.

The eleven equivalent sidebar icons now match the pinned Management Center SVG markup and base attributes, with notices and fixture. This is static icon parity only; full computed-style, layout, interaction and screenshot parity against the running reference remains unverified.

### Automated post-compilation qualification

The scheduled read-only scan now compiles the actual implementation candidate, then runs static parity, all local regression tests, native Claude/Codex qualification and browser QA before publishing a draft. The write job independently recompiles from immutable evidence. If the repository owner deliberately sets `GHOST_LIVE_EVAL_ENABLED=1`, configures `GHOST_EVAL_PROVIDER`, `GHOST_EVAL_MODEL`, optionally `GHOST_EVAL_JUDGE_MODEL`, and supplies the appropriate dedicated Actions secret `GHOST_EVAL_OPENAI_KEY` or `GHOST_EVAL_ANTHROPIC_KEY`, live evaluation becomes a blocking pre-draft gate (five synthetic cases, 15 model requests per run). Disabled evaluation is not a pass and never incurs API charges. Do not expose paid secrets to pull request code. The default schedule remains review-only without opt-in paid inference. GitHub-generated PR events may not trigger normal PR CI with GITHUB_TOKEN; the pre-draft tests are therefore executed in the scheduled run itself.

Actual compare evidence was checked for the code-review skill (fixed point and untracked files) and the debugging skill (CLI and failure-preserving behavior); root MIT licenses were retrieved at their observed revisions. Those two local rules can now match the observed added lines. The CJK and streaming rules remain dormant until matching evidence is found. Unknown capability authoring is not claimed.
