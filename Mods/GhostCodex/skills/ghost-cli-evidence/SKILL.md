---
name: ghost-cli-evidence
description: "Apply when command-line tools collect or transform engineering evidence."
---

# FAILURE-PRESERVING CLI EVIDENCE

## When to use

Apply when command-line tools collect or transform engineering evidence.

## Method

For command-line evidence collection, preserve the command's original exit status and diagnostic output while creating a separate redacted summary. Distinguish empty successful results from failed or truncated collection; capture versions, input scope and reproducible invocation. Test both the expected success case and a controlled failure, and do not let formatting, filtering or logging turn a failed command into a passing check. Avoid storing secrets or unrelated local data.

## Definition of done

- preserve original exit status
- separate diagnostic and summary
- controlled failure test

## Must not

- invented verification results
- unrequested changes or external actions

For prompt improvement, express only relevant instructions and acceptance checks. Do not execute the draft. For direct authorized work, report actual evidence.
