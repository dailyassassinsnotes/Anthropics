# Anthropics — Claude Code Mods by dailyassassinsnotes

This repository is a collection of mods and skills for [Claude Code](https://claude.com/claude-code),
all made by the repository owner, **dailyassassinsnotes**.

> Personal project. Not affiliated with, sponsored, or endorsed by Anthropic, PBC, and not an official Anthropic product.

## Mods

| Mod | Plugin | Version | What it does |
| --- | --- | --- | --- |
| [GhostPrompts](https://github.com/dailyassassinsnotes/Anthropics/tree/main/Mods/GhostPrompts) | `ghost` | 3.0.0-rc.14 | Adaptive prompt improvement with end-to-end build, physics, rendering, camera, interaction and verification requirements where relevant. Never submits a prompt automatically. |
| [GhostCodex](Mods/GhostCodex) | `ghost` | 3.0.0-rc.14 | Original Ghost skills for Codex and ChatGPT. |
| [GhostBridge](Mods/GhostBridge) | local studio | alpha | One-button local prompt workbench with ChatGPT plan sign-in and optional authorized API-provider fallback and review. |

Full documentation, installation and usage: [GhostPrompts](https://github.com/dailyassassinsnotes/Anthropics/tree/main/Mods/GhostPrompts).

## Quick install

```bash
claude plugin marketplace add dailyassassinsnotes/Anthropics
claude plugin install ghost@ghostprompts-mods
```

Requires Claude Code 2.1.318 or later.

## Repository layout

- [`Mods/`](Mods/README.md): one folder per mod, each a complete Claude Code plugin with its own `README.md`.
- [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json): makes this repository a Claude Code marketplace.
- [`CHANGELOG.md`](CHANGELOG.md): changes per release.

## License

MIT. See [`LICENSE`](LICENSE).

### Shared project skills and local sign-in

Run `node scripts/install-ghost-project.mjs PATH_TO_PROJECT` to explicitly install Ghost skills for Codex and Claude Code in that project without overwriting existing skills. Sign in using the native hosts, or use [Ghost Bridge](Mods/GhostBridge/README.md) for a local ChatGPT plan or API-key prompt rewrite. Existing installations are not silently modified.

### Claude authentication paths

Use the official API key in Ghost Bridge, or sign in natively with `node scripts/ghost-claude.mjs login` and launch a project with `node scripts/ghost-claude.mjs open PATH_TO_PROJECT`. See [Ghost Bridge](Mods/GhostBridge/README.md) for the verification button and authentication boundaries.

### Stable qualification

See [Ghost 3.0 Stable gates](Mods/GhostPrompts/research/stable-release.md). The release qualification workflow runs native host tests and browser/security QA. Live account and quality verification remain explicit local steps; passing mock CI alone is not a stable release.

### Ghost for Codex: pre-submit draft editor

Launch `node scripts/ghost-codex.mjs PATH_TO_PROJECT`, type a draft, press Ctrl+G, click Ghost in the local editor and Save to Codex draft. Codex Desktop uses the supported Ghost plugin picker/icon or the separate Ghost Bridge with Copy prompt. No native desktop composer interception is claimed. See [Ghost Codex](Mods/GhostCodex/README.md).
