# Ghost Bridge — local prompt studio (alpha)

A one-button interface that works independently of the Claude and Codex composer. It uses official OpenAI Responses and Anthropic Messages APIs with **separate user-supplied API keys**, which may incur API charges; it does not consume or intercept a Claude or ChatGPT subscription token. Native Ghost integrations continue to use the host's own login. Cross-provider fallback and critique are disabled by default and require per-request opt-in; at most two model calls. No prompt is automatically submitted to another chat or executed. The buttons open native Codex and Claude Code separately; they do not connect accounts. The first rewrite is preserved if the optional review fails.

## Run locally

Requires Node.js 22 or later. Configure environment variables securely on your own computer: `OPENAI_API_KEY` with `GHOST_OPENAI_MODEL`, and/or `ANTHROPIC_API_KEY` with `GHOST_ANTHROPIC_MODEL` (use a supported model ID from your provider). Do not place secrets in this repository or paste them into the studio.

From the repository root, run `node Mods/GhostBridge/server.mjs`, then open `http://127.0.0.1:4175`. The server binds to loopback, rejects nonlocal Host headers and cross-origin POSTs, requires a per-process token, serves a restrictive CSP, limits request size and allows one in-flight request. API keys stay on the server; likely secrets are rejected on a best-effort basis, not a privacy guarantee. Do not expose this development server to a network. Stop with Ctrl+C. The studio does not persist drafts or credentials; provider retention terms still apply.

Run `node --test Mods/GhostBridge/engine.test.mjs`. The tests use fake responses, not paid API calls. Real provider accounts, actual sign-in, and native app integration must be tested separately.
