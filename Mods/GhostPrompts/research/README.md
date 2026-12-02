# Reference research and review policy

Ghost is independently authored. `upstream.json` pins 14 repositories for metadata monitoring. For the six newly supplied productivity/design/knowledge sources, reviewed README, file trees and representative skill sections; this is not a full source audit. For the four defensive-only sources, reviewed repository descriptions/README excerpts, not operational bypass implementations. CLIProxyAPI provider separation was reviewed previously; current HEAD is a monitoring baseline, not a new full audit. No upstream code, assets, benchmarks or prompt text are bundled. License and attribution must be checked before any future reuse; no blanket license assumption applies. The attached purported system-prompt excerpt was treated as unverified external material; its text is not stored in Ghost. The linked X post could not be independently retrieved.

## Review process

The scheduled workflow compares pinned commits daily and opens or updates a review issue. It reads revision metadata, not executable code. Do not automatically execute upstream content, advance pins, copy external prompts, remove safeguards or merge unreviewed changes. For benign candidates, author an original adaptation, add regression and behavioral evaluation cases, review security and licensing, and merge only after checks and approval. For defensive-only sources, limit review to safe robustness and provenance implications.

Read-only local check: `python3 scripts/watch-ghost-upstreams.py`.

## RC.3 research extension

Registry now tracks 19 GitHub repositories (seven defensive-only). See [product research](product-research.md) for review scope, public product references and limitations. Website references are reviewed manually; the scheduled metadata watcher checks GitHub revisions only. No external content is automatically imported.

## RC.4 runtime independence

`upstream.json` is a development-only monitoring registry, not a source of prompt text. The watcher and registry consistency checks use it; the Claude, Codex and Bridge rewrite paths use packaged local skills. The product research summary omits external website URLs by maintainer preference. A standalone Bridge test verifies the local library works with a mocked model provider even when the entire research directory is absent. Real inference still requires authorized model access.
