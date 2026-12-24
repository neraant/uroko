---
name: tdd
description: Test-first development of the server rules that matter, on real Postgres. Use when adding or changing a business rule in packages/server, fixing a bug, or writing any test.
---

# Test-driven development

Work in vertical slices: one failing test, the smallest code that passes it, repeat. Do not write all the tests first. Refactor after the tests are green, not inside the loop. For a bug, the first test reproduces it.

## What to test

Not everything. Write a test when a silent break would cost something:

- A business rule, a permission, or access to another user's data.
- A constraint that must hold under parallel requests.
- A security rule, such as a foreign origin or secrets in logs.
- A bug that has happened.

Do not test what a library, Postgres, TypeScript or a zod schema already guarantees, plain reads and writes without a rule, mappers, texts, styles, or the same rule again at another layer.

## Where tests go

| What                                      | Where                                                                       |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| Business behavior, permissions, conflicts | Next to the use case in `packages/server/src/module/<feature>/application/` |
| User flows                                | `apps/web/e2e/`, see the `verify` skill                                     |

Domain code, repositories and routers are covered through the use cases and flows that call them. There are no frontend unit tests. Ask before testing anywhere else.

## Use-case tests

- Run `pnpm db:start` once, then `pnpm --filter @workspace/server test <file>`.
- Call `createTestDatabase()` from `@workspace/database/testing` in `beforeAll` and `drop()` in `afterAll`. Each file gets its own migrated database, so files run in parallel.
- Build the use case with its real repositories and call it the way the transport does.
- Read state back through a use case or repository, not through SQL written in the test.
- Never mock the database or our own modules. A third-party service (email, payments) goes behind a port with a fake that behaves like the real service, including its failures.
- Cover the success path, each rule the feature adds, and access by a forbidden or another user.
- If a rule depends on a unique constraint or a lock, test it with concurrent calls (`Promise.allSettled`).

## Keep a test only if

- It fails when the behavior breaks. See it fail for the expected reason before writing the code.
- It survives a refactor that does not change behavior.
- Its expected values come from the acceptance criterion or a worked example, not from repeating the calculation in the code.
- Its name states the behavior: "rejects a duplicate title for the same owner".
