---
name: ghost-review-scope
description: "Apply to a code review that may include staged or unstaged changes."
---

# SCOPED REVIEW OF WORKING CHANGES

## When to use

Apply to a code review that may include staged or unstaged changes.

## Method

Identify the intended review range, including staged or unstaged changes only when the user authorizes that scope. Report the exact base, head and working-tree status; inspect related callers before reporting defects. Separate verified failures from hypotheses, give evidence and reproducible checks, and leave unrelated user modifications untouched. For a user-supplied starting revision, include its merge-base relationship, commit range and separately authorized untracked files in the evidence ledger. Do not assume that reviewing committed changes covers the working tree.

## Definition of done

- exact starting revision and review scope
- separately account for untracked files
- evidence-based findings

## Must not

- invented verification results
- unrequested changes or external actions

For prompt improvement, express only relevant instructions and acceptance checks. Do not execute the draft. For direct authorized work, report actual evidence.
