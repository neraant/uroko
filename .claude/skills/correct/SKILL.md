---
name: correct
description: Turn a repeated agent mistake into something the repo makes impossible, by architecture first, then types, lint, a test, and docs last. Use for /correct after correcting the agent.
disable-model-invocation: true
---

# Correct

Agents keep making the same mistakes in this repo. Change the repo so the next agent cannot.

Assume the next agent sees only the files it opened, copies the nearest example, and takes the shortest path that compiles.

## Find the mistakes

Read the correction you were just given, recent commits, reverts, PR review comments and the `## Rules` table in `AGENTS.md`. Group mistakes into classes. Work on a class once it has happened twice, or when the operator asks for it.

## Fix each class at the highest level that works

1. **Architecture.** One owner for each piece of state, one supported way to do each task. Hide internals so the wrong import fails. Delete old ways and dead code that an agent would copy.
2. **Types.** Make the bad state impossible to write.
3. **Lint or a CI check.** The error message names the file, type or function to use instead.
4. **Test.** It fails when the behavior breaks and survives a refactor.
5. **Docs.** Only for judgment calls. Nothing fails when an agent ignores them.

Fix one class per commit. Prove that each new check fails on the real past mistake and passes on the fixed code. It must run in `pnpm check`.

## Protected files

You may not edit these (deny rules in `.claude/settings.json`):

- `eslint.config.mjs`, `eslint/**`, `tsconfig.base.json`, `knip.json`, `turbo.json`, `.prettierrc`
- `lefthook.yml`, `commitlint.config.mjs`, `.github/workflows/**`
- `.claude/settings.json`, `.claude/hooks/**`

Do not work around this with shell commands, scripts or subagents. When the fix belongs in one of them, give the operator the exact patch and the error message it will print, then stop. After they apply it, prove that it works.

## Update the rules table

Keep `## Rules` in `AGENTS.md` current: `Rule | Enforced by`, naming the lint rule, type, test or hook, or `docs only`. If a broken rule was already listed as `docs only`, move it to a higher level now. Remove a rule once the mistake is impossible and the error message explains itself.

**Reply with:** each class, its evidence, the level you chose, and why a higher level did not work.
