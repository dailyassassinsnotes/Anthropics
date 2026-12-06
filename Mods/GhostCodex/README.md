# Ghost for Codex — 3.0.0-rc.5

The native plugin exposes a Ghost composer icon and a prompt-improvement starter. Install from the Ghost Mods marketplace and select Ghost in the supported plugin picker. It uses the host model and login, but it cannot intercept an unsent desktop draft or add a native pre-submit toolbar button: no supported desktop extension point for this behavior was verified.

## One-click Ghost draft editor for native Codex CLI

Requires Node 22 and official Codex on PATH. From the repository root run `node scripts/ghost-codex.mjs PATH_TO_PROJECT`. Type a draft in Codex and press **Ctrl+G** (the native external-editor shortcut). A local Ghost editor opens in your browser with your actual unsent draft. Select an authorized provider, click **Ghost**, review or edit, then **Save to Codex draft**. Return to Codex; nothing is submitted until you press Enter. Cancel leaves the original file unchanged. Ctrl+C in the editor terminal cancels; a 30-minute expiry also leaves it unchanged. This launcher changes VISUAL/EDITOR only for the launched Codex process; it does not modify global config or credentials. If a Windows installation only has a `.cmd` shim, set VISUAL/EDITOR in PowerShell and start `codex` normally: `$env:VISUAL = 'node "C:/Path/Anthropics/Mods/GhostBridge/server.mjs" --codex-editor'; $env:EDITOR = $env:VISUAL; codex`.

The editor uses the same Ghost Bridge mastery library and provider routes: separately authorized official ChatGPT plan SIWC or configured API keys. It does not reuse native Codex account tokens; the browser may request login again. The native Codex session itself continues to use its own account. Only the supplied draft file can be saved, through a protected loopback session; no automatic submit, no arbitrary file API. Do not paste secrets into the editor. Real Windows/desktop QA and live provider verification still required.

## Desktop fallback

Run `node Mods/GhostBridge/server.mjs` and open `http://127.0.0.1:4175`. Use the Ghost button and Copy prompt, then paste into Codex Desktop. This is a companion UI, not a button inside the native desktop composer. No slash command is needed. The shared 34 skills are still installed natively through the plugin marketplace.

Official references: https://developers.openai.com/plugins/build/plugins and https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/tui/src/external_editor.rs .

RC.3 adds six product/creative/engineering/data tracks to the same shared library. Existing project-local skills are not overwritten by the installer; review upgrades separately.

RC.4 adds five local practical prompt-pattern skills and concrete original examples. No remote catalog or monitoring registry is required for rewriting.

RC.5 adds seven concrete local workflows with a development-only capability inventory and adaptation ledger. Live comparative evaluation remains pending.

## Synchronized updates

The Ghost upstream compiler advances the Claude and Codex manifest versions together when a new static skill candidate is generated. After an approved publication, update Ghost through Codex's native plugin marketplace/picker. Claude's dropdown Update does not install or modify Codex plugins. Native Codex Desktop custom pre-submit dropdown support remains unverified.
