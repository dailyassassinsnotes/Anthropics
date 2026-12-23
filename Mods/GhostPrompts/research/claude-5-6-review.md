# Claude Opus 5.6 and Sonnet 5.6 review, 23 December 2026

Both models were announced by Anthropic on 21 December 2026. Pages read: Prompting Claude Opus 5.6, What's new in Claude Opus 5.6, Prompting Claude Sonnet 5.6 and Refusal categories (URLs in `website-sources.json`), parts of Prompting best practices, and the announcement. Facts are restated in Ghost's own words.

| Finding in the documentation | Effect on Ghost |
| --- | --- |
| Thinking is always on and spends from the output limit; an answer can come back empty | Supports the larger reply cap. The native call now pins `medium` effort, so an alias that moves to another model does not change how much is spent |
| Asking for written-out reasoning can be declined | The library tells Ghost to ask for a short explanation or evidence instead |
| Refusals carry a category such as `cyber` or `bio` | The Bridge shows it. `$.model.complete` does not expose it, so the native plugin cannot |
| These models write concisely, keep visuals simple, may read too much, and may start before stating a plan | One conditional line for each, added only when the task needs it |
| Claude Code builds its own requests | API parameters stay out of Claude Code prompts |

The pasted engineering framework supplied with the request was compared with the library. Its useful parts (repository study first, measured baselines, evidence before completion, severity-ranked findings) already exist there, so no duplicate skill was added.

## Limits

A prompt cannot switch off a safeguard or guarantee compliance. Ghost does not enable the documented fallback model by itself, because a second model call needs the user's consent. No live model call was made; the four new evaluation cases are recorded as not run.

The four documentation pages are registered in the website watch. A live check on 23 December 2026 reached them, but the server sends neither an `ETag` nor a `Last-Modified` header, so the watch reports `no-validator` and cannot detect a change yet. Review them by hand when a new Claude model is announced.
