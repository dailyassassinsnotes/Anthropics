# Provider integration and authorization boundaries

## Implemented in this branch

- Claude Code: existing native Ghost control and model completion through the host; no access to its OAuth credentials. Existing draft preservation, secret filtering, cancellation and non-submission behavior are retained.
- Codex/ChatGPT: a separate skills-only package uses the active host's model. It does not claim a pre-submit native composer button. No connector needs authentication for the skills themselves.
- If only one host is installed, use that host's Ghost workflow. Cross-provider review is not automatic in native host plugins. The separate local [Ghost Bridge](../../GhostBridge/README.md) supports explicit opt-in fallback and critique with independently configured API keys. It does not implement subscription OAuth.

## Authorized integration path (future work)

- For an open-source local Ghost companion, use the documented Sign in with ChatGPT integration when eligible; use its official OAuth registration and consent, exact loopback callback, state, nonce, PKCE, identity and scope validation, protected storage, refresh/revocation and supported Responses API. For Codex app-server use the documented integration for ChatGPT plan usage. For separately billed OpenAI API usage, require an explicit API-key configuration and billing choice. Website identity sign-in and plan usage approval are distinct.
- For Claude external API use, use the user's own Anthropic Console API key or a supported cloud provider. For native Claude Code, leave sign-in to the published host. Do not reuse Claude Code's OAuth client ID, token endpoint or subscription token in a third-party app: Anthropic explicitly restricts this. Never collect browser cookies or credentials.
- Cross-model comparison is optional and needs separate authorization and explicit consent to transfer redacted prompt content. When unavailable, use the current host; do not incur undisclosed API charges. Keep a bounded critique loop and require evidence rather than voting between models.
- Any MCP or external app integration must have a specific product need, scoped permissions, consent, least privilege, documented APIs, and tests for disconnected accounts, declined consent, revocation, cancellation, costs and failure recovery. Never hard-code provider tokens.

Official documentation reviewed 2026-12-02:
- https://code.claude.com/docs/en/legal-and-compliance
- https://developers.openai.com/siwc/token-sharing-open-source
- https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server
- https://developers.openai.com/plugins/build/plugins
