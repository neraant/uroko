# Example module (TEMPLATE-EXAMPLE)

Three procedures and the page `/examples` that show the patterns a real feature needs. They have no product value: delete
them once the project has its first real module.

| Procedure                               | Shows                                                  |
| --------------------------------------- | ------------------------------------------------------ |
| `example.create` `POST /examples`       | Unique constraint under parallel requests              |
| `example.rename` `PATCH /examples/{id}` | Transaction, row lock, permission by owner             |
| `example.list` `GET /examples`          | Read without an entity, scoped to the workspace, pages |

## Request flow

1. `src/app/orpc.handler.ts` matches the URL to a procedure of the contract.
2. `src/shared/orpc/orpc.middleware.ts` adds a request logger and opens the scope, or answers 401. Then oRPC validates
   the input with the contract schema.
3. `transport/example.router.ts` calls the use case with the scope and the input.
4. `application/create-example.use-case.ts` creates the entity and calls the port.
5. `infrastructure/example.drizzle.repository.ts` implements the port. A unique violation becomes a domain error.
6. `application/mapper/example.mapper.ts` turns the entity into the DTO.
7. If something throws, `src/shared/orpc/orpc.error.ts` turns the `AppError` into the HTTP error from the contract. The
   client picks a text by the domain code from `example.error-code.ts`.

## Layers

`shared` is `packages/server/src/shared`, `contract` is `packages/contract`. ESLint enforces this table
(`eslint/boundaries.mjs`).

| Layer             | Responsibility                                   | May import                                                        |
| ----------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| `domain/`         | Entity, business rules, domain errors            | shared, contract                                                  |
| `application/`    | Use cases, ports, mappers, permission checks     | domain, shared, contract                                          |
| `infrastructure/` | Port implementations: Drizzle, external services | domain, application, shared, contract, database, libraries        |
| `transport/`      | Contract procedure to use case                   | application, shared, contract, `@orpc/server`                     |
| `example.api.ts`  | Wires the module; the only file others import    | all layers of this module, `*.api.ts` of others, shared, database |
| `src/app/`        | Wires modules together                           | `*.api.ts` of modules, shared, database, contract                 |

Web (`apps/web/src`): `app/` has the routes and is the only layer that may call the server, `module/<feature>/` has the
UI and imports only itself, `shared/`, the design system and the contract.

## Recipes

- **Transaction.** The use case gets `transaction` instead of a repository (`rename-example.use-case.ts`), and
  `createExampleTransaction` builds the repositories on `tx`. Load what you change with `FOR UPDATE`.
- **Scope.** A use case gets `scope`: `workspace` is whose data is open, `actor` is who is signed in. They differ only for
  an admin in someone else's workspace. Limit every query by `workspace` and record `actor` as the author.
- **Role.** `requireWorkspaceRole(...)` after `authedMiddleware` says whose workspace fits the procedure, and
  `adminMiddleware` lets only an admin in.
- **Admin log.** Put `authedMiddleware` on the whole router or on `os` before picking a procedure, never after
  `os.<procedure>`: there it runs after the validation and loses the target. It logs each call of an admin in someone else's workspace. The contract tells it what to
  write: declare `method: "GET"` on every read, and name the main ID of the input `id`. Without `id` the first field that
  ends with `Id` is the target.
- **Implicit change**, such as marking as read: do it only if `isOwnWorkspace(scope)`.
- **Ownership.** Check `canEdit<Feature>(scope, entity)` after loading. "Does not exist" and "not yours" give the same
  `NOT_FOUND`, so nobody can probe ids.
- **List and read.** Scope the query to the workspace and select DTO fields, without the entity. Order by `(createdAt, id)`,
  index both after the owner, give `createdAt` `precision: 3`, and use `src/shared/pagination`.
- **Entity.** Start with a plain type, as here. Make it a class once it has rules of its own to protect.
- **Call another module.** The factory declares `modules: () => { billing: { api: BillingPortType } }`, and
  `application/port` declares the small port type. Call `modules()` on a request, not in the factory. See "Module
  assembly" in `docs/plan/architecture.md`.
- **Another module must change together with ours.** Publish an event of `src/shared/event` with our `tx`. The handlers of
  other modules run in the same transaction.
- **Live update of open tabs.** After the commit call `realtime.publish(channel, event)`, as in both use cases here. The page
  listens with `useUserChannel` (`example-list.tsx`), or `useChannel` for another channel: `onEvent` reacts to an event, which
  may arrive twice, and `onSync` loads what may have been missed. A module that owns a channel kind says who may listen in
  its `channels` field.
- **External services** (email, payments) are called after the commit, never inside a transaction: a rollback cannot
  unsend an email, and a slow call holds the locks.
- **Public procedure.** Leave out `authedMiddleware` and add the path to `PUBLIC_PROCEDURES` in
  `src/app/app.container.test.ts`. If only some procedures are public, put `authedMiddleware` before the input:
  `const authed = os.use(authedMiddleware)`.

## Copy it for a real feature

1. Contract: `packages/contract/src/<feature>/` with schema, permission, error codes and contract. The
   modules of the plan are already in `app.contract.ts`.
2. Database: `packages/database/src/schema/<feature>.schema.ts`, then `pnpm db:generate --name <feature>` and
   `pnpm db:migrate`.
3. Server: copy this folder to `src/module/<feature>/`, and rename.
4. Fill `create<Feature>Module` in `<feature>.api.ts`. The modules of the plan are already wired in
   `src/app/app.container.ts`, only a new one is added there.
5. Write the use case test first. Put every rule that must survive parallel requests into a database constraint.
6. UI: copy `apps/web/src/module/example/` and `apps/web/src/app/(main)/(app)/examples/` (`page.tsx` and `layout.tsx`). Write the texts,
   with one for every error code, in `apps/web/src/shared/i18n/messages/<feature>.{en,ru}.ts`, and send the errors a user can fix in a field to that field (`utils/example-form.error.ts`).
7. E2E: copy the flows you need from `apps/web/e2e/example.spec.ts`, run `pnpm e2e` and look at the screenshots.

## Delete it

- [ ] `packages/server/src/module/example/` (this folder)
- [ ] The marked lines in `packages/server/src/app/app.container.ts`
- [ ] `apps/web/src/module/example/`, `apps/web/src/app/(main)/(app)/examples/` and `apps/web/e2e/example.spec.ts`. The helpers in
      `apps/web/src/shared` and `apps/web/e2e` stay: auth uses them.
- [ ] `apps/web/src/shared/i18n/messages/example.{en,ru}.ts` and the marked lines in `messages.const.ts` next to that folder
- [ ] The example step of `apps/web/e2e/i18n.spec.ts`: move it to your first feature, it covers Russian dates and errors
- [ ] `packages/contract/src/example/` and the two marked lines in `packages/contract/src/app.contract.ts`
- [ ] `packages/database/scripts/seed-example.ts` and the two marked lines in `packages/database/scripts/seed.ts`
- [ ] `packages/database/src/schema/example.schema.ts`, then `pnpm db:generate --name drop-example` and
      `pnpm db:migrate`. Keep the old migration files.
- [ ] Keep `packages/contract/src/shared` and `packages/server/src/shared`: your next module needs the pagination
      and unique violation helpers.
- [ ] `grep -rn TEMPLATE-EXAMPLE . --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git` lists anything
      left, including other packages and docs
- [ ] `pnpm check`
