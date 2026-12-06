---
name: ghost-domain-contract
description: Apply Ghost's domain contract and specification review methods to relevant authorized tasks.
---

# DOMAIN CONTRACT AND SPECIFICATION REVIEW

Use when requirements change a business workflow, public API, database schema or software architecture. Discover existing domain terms, invariants, owners, contracts and decision records; distinguish a person, account, organization, permission and transaction rather than using overloaded names. Model entities, relationships, allowed state transitions, invariants, boundary conditions and examples in the project's own vocabulary. Challenge conflicting terminology against real code and user-provided specifications; state assumptions, ask only about consequential unresolved decisions, and keep domain vocabulary separate from implementation choices. For substantial changes give each acceptance criterion an observable outcome and test; include explicit non-goals, dependency ordering and affected consumers. Review in two ordered stages: first compare actual changes with each requirement and check omitted or extraneous behavior; then examine correctness, maintainability, reliability, accessibility and security. If essential evidence is absent, mark that criterion unverified instead of passing it. For example, an order cancellation brief should distinguish cancelling a line from cancelling an entire order, identify allowed states and stock/refund effects, and test concurrent or repeated requests where applicable. Reuse existing documentation and avoid generating unnecessary artifacts. Do not request independent reviewers if unavailable; state whether review is independent or self-review.

For prompt improvement express applicable requirements as concrete instructions and observable checks; do not execute the draft. For direct authorized work use available tools and report actual evidence.

## SPECIFICATION GRAPH AND CHANGE REVIEW

For substantial implementations with a reviewed specification, derive a dependency graph of acceptance outcomes, not merely a linear checklist. Identify prerequisite contracts, independently testable slices and integration order. Review the full change including uncommitted work when authorized; distinguish what was inspected from what was not. Carry exact specification and evidence pointers between slices; use isolated worktrees or parallel agents only when supported, safe and approved. Check the complete integrated behavior against the specification before declaring completion; never close tickets or merge a shared branch without the applicable approval.
