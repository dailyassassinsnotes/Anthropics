# Ghost for Codex and ChatGPT (beta candidate)

A portable skills-only package authored for Ghost. Select Ghost in a supported plugin picker or ask the host in plain language to improve a draft using Ghost; no slash command is required. This uses the host's own model and login. It does not intercept an unsent composer draft, add a native toolbar button, access credentials, or automatically send an improved draft. The user reviews the returned text before using it.

The repository marketplace is defined at `.agents/plugins/marketplace.json`. On a supported Codex/ChatGPT desktop build, open the repo, restart if needed, open the Plugins Directory and install Ghost from the Ghost Mods marketplace. Native Claude Code keeps its existing Ghost control. Local discovery and actual installation require a runtime test; this package has not been published to the universal plugin directory.

For optional cross-provider connectivity, see `../GhostPrompts/docs/provider-integration.md`. No separate provider account is necessary for the host-native skill workflow.

For a project-local installation without a plugin picker, use `node scripts/install-ghost-project.mjs PATH_TO_PROJECT` from the repository root; the script installs identical original Ghost skills under `.agents/skills` and `.claude/skills` without overwriting existing files. Use native Codex and Claude sign-in separately. Ghost Bridge is available for official ChatGPT plan inference and API-key review, not as a native composer extension.
