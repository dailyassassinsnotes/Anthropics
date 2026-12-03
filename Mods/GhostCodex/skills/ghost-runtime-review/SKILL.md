---
name: ghost-runtime-review
description: Apply Ghost's real runtime diagnosis and safe migration methods to relevant authorized tasks.
---

# REAL RUNTIME DIAGNOSIS AND SAFE MIGRATION

Use for browser products, debugging, audits, compatibility upgrades and replacement of existing components. Map the actual entry points and data flows; reproduce the reported behavior on a controlled environment and record expected versus observed output. For browser changes inspect DOM, computed styles, screenshots, console and relevant network results, test the real user journey with keyboard and touch when applicable, and collect before/after evidence. For performance investigate measured bottlenecks rather than optimizing speculative code; record environment and workload. For failures prioritize a minimal reproducible case, isolate variables, test hypotheses, add regression tests and verify the fix against affected consumers. Distinguish read-only audit from authorized modification; identify severity, evidence, actual impact and a focused remediation. For migrations enumerate compatibility and data invariants, readers/writers, version combinations and rollback constraints. Prefer staged additive changes, verified backfill or transition, compatible dual operation only where required, and removal after dependent consumers are confirmed migrated. For example, a database field replacement should preserve existing records, prove both old and new clients work during transition, reconcile migrated values and provide rollback criteria; do not execute production migration without approval. Never declare a fix based on a static diff or mock alone if real behavior remains unverified.

For prompt improvement express applicable requirements as concrete instructions and observable checks; do not execute the draft. For direct authorized work use available tools and report actual evidence.
