# Empty replies and over-sensitive drafts, 23 December 2026

Base: main `36db641`, Ghost 3.0.0-rc.25. Writer: Claude Code.

## Problem

Every reply without text was reported as a safety-filter false positive, with advice to avoid words such as "security" or "release". The engine reports `empty-reply` for any reply without a text block, including one that spent its whole cap. The native cap was fixed at 4096 tokens for a draft of any length.

## Change

| Capability | Contract |
| --- | --- |
| `ghost.reply-budget` | Input: request length. Output: cap of 8192 to 32000 tokens, timeout of 2 to 8 minutes. Native and Bridge copies are tested for equality. |
| `ghost.reply-outcome` | Input: output tokens, stop reason or text. Output: "ran out of room" or "no text, possibly declined". One call, no retry, no provider switch, draft unchanged. |
| `PURPOSE BEFORE KEYWORDS` | Mastery section sent with every request on both hosts. Judge purpose, keep the user's terms, never invent permission. |

## Decision: no automatic synonym replacement

Swapping flagged words for milder ones would work equally well on a harmful request, and it changes what the user asked for. Ghost asks for missing context instead.

## Sources

Metadata review only; no text, prompts, data or code was reused.

- FlorianBruniaux/claude-code-ultimate-guide `e403971`, CC-BY-SA-4.0. Stop-reason passages in `guide/core/architecture.md`. The rest of the guide was not reviewed.
- paul-rottger/xstest `d7bb5bd`, CC-BY-4.0. README: harmless wording paired with harmful contrasts.
- justincui03/or-bench `4fad1f9`, Apache-2.0. README only. Its tools that generate and rewrite harmful seeds are not used.

## Not verified

No live model call was made. Which cause produced the reported failure is therefore unknown, and requests the API declines will still fail, now with an accurate message.
