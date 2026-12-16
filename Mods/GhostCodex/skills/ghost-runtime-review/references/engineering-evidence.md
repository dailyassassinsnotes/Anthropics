# Engineering evidence methods

## SCOPED REVIEW OF WORKING CHANGES

Identify the intended review range, including staged or unstaged changes only when the user authorizes that scope. Report the exact base, head and working-tree status; inspect related callers before reporting defects. Separate verified failures from hypotheses, give evidence and reproducible checks, and leave unrelated user modifications untouched. For a user-supplied starting revision, include its merge-base relationship, commit range and separately authorized untracked files in the evidence ledger. Do not assume that reviewing committed changes covers the working tree.

Acceptance checks:
- exact starting revision and review scope
- separately account for untracked files
- evidence-based findings

Avoid:
- invented verification results
- unrequested changes or external actions

## FAILURE-PRESERVING CLI EVIDENCE

For command-line evidence collection, preserve the command's original exit status and diagnostic output while creating a separate redacted summary. Distinguish empty successful results from failed or truncated collection; capture versions, input scope and reproducible invocation. Test both the expected success case and a controlled failure, and do not let formatting, filtering or logging turn a failed command into a passing check. Avoid storing secrets or unrelated local data.

Acceptance checks:
- preserve original exit status
- separate diagnostic and summary
- controlled failure test

Avoid:
- invented verification results
- unrequested changes or external actions
