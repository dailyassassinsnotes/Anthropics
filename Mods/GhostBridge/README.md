# Ghost Bridge — local prompt studio (3.0 beta candidate)

One-button prompt improvement using ChatGPT plan (official local open-source Sign in with ChatGPT), OpenAI Responses API key, or Anthropic Messages API key. Separate account authorization; no private provider endpoints, token relay, or Claude subscription-token access. Optional explicitly selected fallback and cross-provider review are limited to two model requests. Nothing is submitted to another chat or executed automatically.

## Run

Node.js 22 or newer. From the repository root run `node Mods/GhostBridge/server.mjs`, then open `http://127.0.0.1:4175`. Select Continue with ChatGPT to approve plan usage in OpenAI's browser flow. Choose a model from the account catalog. Or securely configure `OPENAI_API_KEY` + `GHOST_OPENAI_MODEL` and/or `ANTHROPIC_API_KEY` + `GHOST_ANTHROPIC_MODEL` in your own environment before starting the service. API usage is billed separately. ChatGPT plan availability and model entitlements depend on your account.

Use the native Claude Code and Codex sign-in flows for their respective project sessions; install shared skills with `node scripts/install-ghost-project.mjs PATH_TO_PROJECT`. Ghost Bridge does not replace the native Codex agent runtime or its composer. It does not proxy arbitrary API traffic or forward credentials between hosts.

OAuth uses a loopback callback, fresh PKCE/state/nonce, issuer and signed identity verification, explicit plan scopes, an account catalog, serialized renewal and best-effort revocation. Only host ID and registration metadata are saved under `~/.ghost-bridge/registration.json`; access, refresh and ID tokens remain in process memory. On restart select the saved account and sign in again. To revoke access after a crash, use ChatGPT settings. Never expose this local server over the network. Sign out before stopping. A native Claude subscription is not an external API credential.

Tests: `node --test Mods/GhostBridge/*.test.mjs`. Tests use fake HTTP responses and locally signed identities; real account login and runtime host integration require a separate live smoke test.
