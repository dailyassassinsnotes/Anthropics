---
name: ghost-evaluation
description: "Design and run prompt, skill activation and model evaluations when measuring quality, coverage, or regression. Also covers benchmark datasets and verification of generated deliverables."
---

# SKILL AND PROMPT EVALUATION

## When to use

Apply when the task evaluates prompts, skills, triggering accuracy, model output quality, benchmark coverage or a candidate change. Do not activate for ordinary questions that ask for no evaluation.

## Method

Use for prompt quality, skill activation, regression or dataset evaluation; avoid benchmark scaffolding for ordinary requests. Treat a proposed improvement as a hypothesis. Define a capability matrix by modality, task type, complexity, input structure, tool constraints and output form; use original, permitted representative examples, including held-out cases. Establish the exact baseline, model and settings, permissions, positive and negative trigger examples, required and forbidden behaviors, scoring rubric and observable acceptance conditions. Run comparable baseline and candidate trials; use repeated trials and a fresh, blinded reviewer when justified and supported. Score prompt generation separately from downstream execution. Measure requirement retention, factual correctness, task completion, artifact usability, visual and interaction quality, regressions, latency and cost where relevant. For datasets check provenance, license, schema, permitted use, splits, duplicates, leakage, sensitive fields and coverage before ingestion; prefer synthetic examples when rights or privacy are uncertain. Record PASS, FAIL or NOT TESTED for each criterion with actual evidence; preserve individual failures rather than hiding them in aggregate scores. Distinguish deterministic tests, mocks and live evaluation; a screenshot, catalog count or string test is not proof of model quality. Record failures and demonstrated corrections for later refinement; do not claim universal improvement. Keep methods and fixtures local and self-contained; model access is a separate authorized provider requirement.

## Definition of done

Record baseline and candidate revision, configuration, fixture IDs, per-criterion PASS, FAIL or NOT TESTED, evidence, and material limitations. Review positive and negative trigger cases. Do not claim quality gains unless the comparison supports them.

For prompt improvement express only relevant requirements without executing the draft. For separately authorized direct work use supported tools and report actual evidence.
