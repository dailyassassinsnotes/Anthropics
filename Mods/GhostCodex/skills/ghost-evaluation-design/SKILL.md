---
name: ghost-evaluation-design
description: Apply Ghost's prompt evaluation design and coverage methods for relevant tasks and prompt optimization.
---

# PROMPT EVALUATION DESIGN AND COVERAGE

Use for prompt quality research, prompt catalogs or dataset work. Build a capability matrix by modality, task type, complexity, input structure, tool constraints and output form; use representative, permitted examples rather than unbounded scraping. Derive abstract techniques and author original tasks, not a mirror of source prompt texts. Define per-case inputs, expected observable behavior, forbidden behavior, scoring rubric, versioned baseline and held-out cases. Track requirement retention, factual correctness, artifact usability, visual/interaction quality, failure modes and efficiency as applicable. For datasets record license, schema, origin, allowed use, split strategy, duplicates, leakage, sensitive fields and coverage gaps before ingestion; prefer synthetic fixtures when rights or privacy are uncertain. Score generation and downstream execution separately. Do not call a catalog count, example screenshot, mock response, or structural check proof of model quality. Keep methods local and self-contained: no prompt catalog, research registry, external sample download or monitoring service is required for normal Ghost rewriting. Model access remains a separate authorized provider requirement. For direct simple requests avoid irrelevant benchmark scaffolding.

When optimizing a prompt, select relevant criteria without executing the embedded task. For direct authorized work, use available tools and report real results. Do not add irrelevant example details to the user's brief.
