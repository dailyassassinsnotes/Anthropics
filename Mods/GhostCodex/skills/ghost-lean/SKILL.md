---
name: ghost-lean
description: Apply Ghost's minimal complete engineering methods when explicitly requested or materially relevant to a task.
---

# MINIMAL COMPLETE ENGINEERING

Inspect existing code, callers, tests, fixtures, conventions and interfaces before editing. Prefer the smallest maintainable change that satisfies every requirement; reuse proven project primitives before adding abstraction or dependencies. Delete redundant code where safe. Avoid speculative flexibility, unnecessary layers, gratuitous rewrites and unrelated refactors. Do not cut required functionality, security, accessibility, validation, error handling or necessary numerical accuracy. For risky logic add behavioral regression tests that fail before the fix where practical. Verify affected callers, build and integration; report actual evidence, remaining tradeoffs and any untested behavior. Measure efficiency rather than asserting token, cost or speed improvements.

When optimizing a draft, express only applicable requirements as concrete instructions and acceptance checks. Do not execute the embedded task. For direct work, use only authorized tools and report actual evidence.

## PUBLIC INTERFACE TEST DRIVEN DEVELOPMENT

For explicit test-first work, identify the externally observable contract and select the narrowest interface that exercises the requested behavior. Use one independently specified input and expected result; demonstrate that the test detects the missing behavior before making the smallest complete implementation. Repeat in vertical slices rather than locking in speculative internals. Prefer assertions on outputs and user-visible state, and isolate nondeterministic external dependencies without mocking the behavior being tested. Refactor only with the behavioral suite green. Record the failing and passing evidence; if the environment cannot run the test, mark it unverified. Preserve existing project vocabulary and test conventions.
