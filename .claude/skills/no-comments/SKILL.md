---
name: no-comments
description: Remove comments that explain our own code and fix the code they excuse. Use on the diff before a PR, or for /no-comments.
---

# No comments

Spawn Comment Sicko. Act on accepted findings.

## Scope

Use the caller's files or diff. Otherwise use the current diff against the default branch (`master` or `main`), including the working tree and untracked files.

Skip:

- `// TEMPLATE-EXAMPLE` markers. They show what to delete with the example.
- Protected files listed in the `correct` skill. Report what you would change there.

## Steps

1. Spawn the `comment-sicko` agent with the scope. Do not restate its rules.
2. Inspect its report and diff. Reject application-code edits, scope escapes, and deletions that its exceptions protect. A keep survives only with proof that it is about something we cannot change. If a kill is ambiguous, do not restore it. Revert and rerun one rejected report with the failure named. Reject a second, and report it as open.
3. Fix every accepted `MUST KILL` flag at its root in the smallest way: delete a dead path, rename, extract, add a type, use the real API. If the fix needs a new shape, use the `codebase-design` skill. Do not widen the scope, and never add a guard that only hides the symptom.
4. A comment such as `do not remove` or `do not change` states a constraint. Encode it as a type, a lint rule or a test, then delete the comment. If you cannot, report it as open.
5. Run `pnpm check`.

**Reply with:** the number of deleted comments, the kept ones with the reason, the fixes, and open work.
