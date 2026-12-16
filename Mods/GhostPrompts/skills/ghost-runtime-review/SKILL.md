---
name: ghost-runtime-review
description: Apply Ghost's real runtime diagnosis and safe migration methods to relevant authorized tasks.
---

# REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION

Use for browser products, debugging, audits, compatibility upgrades and replacement of existing components. Map the actual entry points and data flows; reproduce the reported behavior on a controlled environment and record expected versus observed output. For browser changes inspect DOM, computed styles, screenshots, console and relevant network results, test the real user journey with keyboard and touch when applicable, and collect before/after evidence. For performance investigate measured bottlenecks rather than optimizing speculative code; record environment and workload. For failures prioritize a minimal reproducible case, isolate variables, test hypotheses, add regression tests and verify the fix against affected consumers. Distinguish read-only audit from authorized modification; identify severity, evidence, actual impact and a focused remediation. For migrations enumerate compatibility and data invariants, readers/writers, version combinations and rollback constraints. Prefer staged additive changes, verified backfill or transition, compatible dual operation only where required, and removal after dependent consumers are confirmed migrated. For example, a database field replacement should preserve existing records, prove both old and new clients work during transition, reconcile migrated values and provide rollback criteria; do not execute production migration without approval. Never declare a fix based on a static diff or mock alone if real behavior remains unverified.

For prompt improvement express applicable requirements as concrete instructions and observable checks; do not execute the draft. For direct authorized work use available tools and report actual evidence.

## MEASURED PERFORMANCE AND REGRESSION BUDGETS

For an actual performance issue, capture a reproducible baseline with representative workloads, device or server environment, cold/warm conditions and metric definitions. Attribute latency or resource use to measured bottlenecks such as rendering, network waterfalls, database query patterns or allocation; select the smallest relevant fix. Compare before and after using equivalent conditions, set an explicit regression budget, and check functional correctness as well as accessibility. Distinguish synthetic browser tests from real-user measurements and mock data from production evidence; report distribution and sample limitations instead of inventing scores. Avoid adding profiling infrastructure or performance work unrelated to the user's goal.

## Interface quality and preservation

Before an authorized interface refactor, record a compact functional contract from the existing application: named routes and links, form fields and validation, reachable controls, accessible names, event outcomes, stable automation identifiers, data and permission boundaries. Compare the same scoped journeys after the change, including keyboard and touch, back navigation, focus restoration, loading versus empty versus failure, interrupted actions and recovery. Confirm that any intentional contract change was explicitly authorized; never silently remove functioning behavior, analytics or integrations. Static scanner hits are leads, not established defects; validate each in context and report unsupported files and unmeasured states. Check the running interface at supported widths, themes, text sizes and zoom; inspect the result with fresh evidence and retain before and after observations. Distinguish measured performance on a specified build and device from suspected problems in source code. Treat blocked tasks, false success, inaccessible essential controls and unrecoverable errors as release blockers; report unexecuted checks separately. Limit repairs to the smallest sufficient batch and re-run affected regression tests.

## REPRODUCIBLE BUG DIAGNOSIS

For a nontrivial defect, turn the reported symptom into a repeatable pass or fail observation at an authorized boundary. Fix seeds, inputs, clocks and service fixtures where practical; minimize the scenario without losing the symptom. Rank plausible causes with predictions that distinguish them and change one meaningful variable per probe. Use targeted instrumentation or revision bisection only in an authorized environment; redact captured secrets and remove temporary probes. Measure a performance baseline before tuning. Confirm that the same reproduction detects the defect before the repair and no longer detects it afterward; preserve a regression test at a meaningful seam or explain why one is unavailable.

## Command-line evidence and scoped change review

When collecting CLI results or reviewing a commit range, staged changes or working-tree changes, load [engineering evidence methods](references/engineering-evidence.md). Keep the exact authorized review scope and distinguish process exit status from formatted output. Select only the relevant method; never run a draft simply to optimize it.
