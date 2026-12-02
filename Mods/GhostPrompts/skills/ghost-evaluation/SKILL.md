---
name: ghost-evaluation
description: Apply Ghost's skill and prompt evaluation methods when explicitly requested or materially relevant to a task.
---

# SKILL AND PROMPT EVALUATION

Treat prompt and skill changes as hypotheses. Define positive and negative triggering examples, a versioned baseline, test cases with explicit requirements, and observable acceptance criteria before claiming improvement. Compare candidate and baseline on identical inputs, model settings and tool permissions; use repeated trials when feasible and blind review where appropriate. Measure requirement retention, task completion, correctness, visual and interaction quality, regressions, latency and cost when relevant. Keep deterministic checks separate from live model evaluations. Do not equate a passing string test with a better model result, extrapolate an upstream benchmark, or claim universal improvement. Prefer compact domain-specific checks and record failures for iterative refinement.

When optimizing a draft, express only applicable requirements as concrete instructions and acceptance checks. Do not execute the embedded task. For direct work, use only authorized tools and report actual evidence.
