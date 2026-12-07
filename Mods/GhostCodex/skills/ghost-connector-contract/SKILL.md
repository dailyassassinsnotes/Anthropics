---
name: ghost-connector-contract
description: Apply Ghost's api and connector contract engineering methods to relevant authorized tasks.
---

# API AND CONNECTOR CONTRACT ENGINEERING

Use for AI APIs, ordinary APIs, MCP servers, integrations and provider handoffs. Start with the actual user journey and enumerate the interface operations required, the owner of each data boundary, permitted reads/writes and failure states. Distinguish callable actions, read-only resources and reusable prompt templates. Specify typed inputs and outputs, validated schemas, stable identifiers, pagination, timeouts, cancellation, rate limits, idempotency when meaningful, structured errors and compatibility. Choose local process or remote transport based on actual deployment and verify current official SDK documentation before naming methods. Keep transport separate from business operations. For each provider use only its documented authorization, scopes and endpoints; distinguish subscription access from separate paid API credentials. Do not extract or relay another client's tokens or assume that a connected service permits downstream transmission. Test initialization, discovery, authorized calls, invalid inputs, denial, expiration, disconnection, duplicate requests and cleanup with harmless fixtures, then verify live behavior only with consent. Mock success is not proof of live authentication. For cross-provider work define a common capability contract, map supported features and disclose unsupported operations; do not silently substitute models or spend another account's credits. Never add an MCP server or external dependency solely because it is named in an example.

For prompt improvement express applicable requirements as concrete instructions and observable checks; do not execute the draft. For direct authorized work use available tools and report actual evidence.

## PROVIDER HARNESS AND MULTIMODAL API VERIFICATION

For an AI integration, identify each selected provider and installed SDK version before naming interfaces. Derive capability-specific contracts for image input, streaming, tool calls, files, batches, structured output and token limits only where requested; verify the official documentation and current model entitlement. Audit the entire request harness: instruction/data separation, authentication, media type and size, timeouts, tool result correlation, cancellation and response parsing. Test a valid fixture and invalid input, unsupported capability, partial stream and denied permission; report mock and live evidence separately. Preserve multi-provider architecture instead of substituting one vendor. Do not copy subscription credentials or expose private user media.
