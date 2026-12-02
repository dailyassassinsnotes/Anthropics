# Provider integration and authorization boundaries

## Implemented in this branch

- Claude Code: direct native Ghost button and model completion through the host; no access to its OAuth credentials. Existing draft preservation, secret filtering, cancellation and non-submission behavior are retained.
- Codex/ChatGPT: a separate skills-only package uses the active host's model. It does not claim a pre-submit native composer button. No connector needs authentication for the skills themselves.
- If only one host is installed, use that host's Ghost workflow. Cross-provider review is not automatic in native host plugins. The separate local [Ghost Bridge](../../GhostBridge/README.md) supports explicit opt-in fallback and critique with independently configured API keys. It now implements the documented local open-source SIWC flow for ChatGPT plan requests, with signed identity verification and explicit scopes. Tokens stay in memory; select a saved registration and sign in again after restart. Native Codex project execution still uses its own login.

## Authorized integration path and remaining work

- Ghost Bridge uses the official local SIWC registration and consent, loopback callback, state, nonce, PKCE, identity and scope validation, in-memory credentials, renewal/revocation and streamed Responses API. A separately embedded Codex app-server with SIWC is not implemented; use the native Codex client for project execution. For separately billed OpenAI API usage, require an explicit API-key configuration and billing choice. Website identity sign-in and plan usage approval are distinct.
- For Claude external API use, use the user's own Anthropic Console API key or a supported cloud provider. For native Claude Code, leave sign-in to the published host. Do not reuse Claude Code's OAuth client ID, token endpoint or subscription token in a third-party app: Anthropic explicitly restricts this. Never collect browser cookies or credentials.
- Cross-model comparison is optional and needs separate authorization and explicit consent to transfer redacted prompt content. When unavailable, use the current host; do not incur undisclosed API charges. Keep a bounded critique loop and require evidence rather than voting between models.
- Any MCP or external app integration must have a specific product need, scoped permissions, consent, least privilege, documented APIs, and tests for disconnected accounts, declined consent, revocation, cancellation, costs and failure recovery. Never hard-code provider tokens.

Official documentation reviewed 2026-12-02:
- https://code.claude.com/docs/en/legal-and-compliance
- https://developers.openai.com/siwc/token-sharing-open-source
- https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server
- https://developers.openai.com/plugins/build/plugins

## CLIProxyAPI research

Reviewed `router-for-me/CLIProxyAPI` tree `52532d8f3d082d21360a192c6d76c8783847de97`: the Codex OAuth and SIWC adapters, Claude OAuth adapter, loopback callback, and Claude-to-Codex example. Its SIWC path separates registration and provider credentials; its older OAuth flows use application-specific client identities. Ghost independently implements only documented SIWC and API-key routes, not those application-specific OAuth flows, protocol impersonation or token relay. See https://github.com/router-for-me/CLIProxyAPI/tree/main/internal/auth and https://github.com/router-for-me/CLIProxyAPI/tree/main/examples/claude-code-codex.

## Explicit Claude connection modes

The local studio has a read-only model-access check for the official API-key route. `scripts/ghost-claude.mjs` launches the unmodified Claude Code client in the user's terminal for login, status, logout or a project session. It does not capture native stdout or handle OAuth credentials. The native Ghost button remains the subscription workflow. The browser studio cannot use that subscription as an API provider. Claude Platform OAuth is a separate beta product for Claude Console organizations and is not consumer subscription OAuth. Reference: https://platform.claude.com/docs/en/manage-claude/oauth-apps/overview and https://code.claude.com/docs/en/cli-reference and https://code.claude.com/docs/en/legal-and-compliance.
