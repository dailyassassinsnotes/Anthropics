# Ghost skill authoring standard

Sources reviewed: [Skills](https://code.claude.com/docs/en/skills), [Artifacts](https://code.claude.com/docs/en/artifacts), [Memory](https://code.claude.com/docs/en/memory), [Best practices](https://code.claude.com/docs/en/best-practices), and the owner's supplied Bengali subtitle of YouTube Jz4QT0vH-MU (02:30–08:25).

1. Identify a repeatable task and the natural trigger language. Start the description with the intended use; include exclusions where they help distinguish adjacent skills. Keep descriptions below the documented 1,536 character listing cap. Do not add unconditional tool grants.
2. Inspect existing canonical entries and examples first. Merge overlapping activation and methods into the best existing owner when the underlying task is the same. Retain distinct techniques, evidence, test cases and provenance; keep separate capabilities when the deliverable or execution boundary differs. Record retired IDs rather than silently discarding behavior.
3. Write the procedure from actual successful work or reviewed evidence. Include the often-missed step, concrete acceptance checks, failure handling and permission boundaries. Mark untested methods as candidates. Avoid generic personas and repeated filler.
4. Keep SKILL.md below 500 lines, move lengthy reference material to local supporting files and link when it should be loaded. Ghost policy: substantive method prose exceeds 200 characters; do not inflate descriptions or prompt length to satisfy this rule. CLAUDE.md is a separate project map, target fewer than 200 lines. Keep stable facts in one authoritative location.
5. Validate both packages, actual trigger and non-trigger fixtures, exact byte parity and duplicate screening. Existing overlap candidates require review; a lexical detector cannot prove semantic equivalence. Automatic compilation blocks suspected duplicates pending a reviewed consolidation. No new skill is installed directly from untrusted sources.
6. Test with equivalent baseline/model/permissions; use concrete pass/fail checks and approved live evaluations, including actual artifact verification where appropriate. Improve or retire the skill based on evidence. Do not claim structural CI proves live quality.

The one-click Ghost workflow remains intact. No mandatory slash invocation, external lookup, memory write, publication or paid inference is added.
