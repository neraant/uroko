# Module guide

How a feature is built, shown on the `student` module: `packages/server/src/module/student`. Copy its pattern. Where another
module shows something better, this guide names the file.

| Procedure                               | Shows                                                     |
| --------------------------------------- | --------------------------------------------------------- |
| `student.create` `POST /students`       | An entity, a default taken from another module            |
| `student.update` `PATCH /students/{id}` | Transaction, row lock, permission by owner                |
| `student.list` `GET /students`          | Read without an entity, scoped to the workspace, pages    |
| `group.addMember`                       | Unique constraint under parallel requests, a domain error |
| `chat.send`                             | Live update of open tabs                                  |

## Request flow

1. `src/app/orpc.handler.ts` matches the URL to a procedure of the contract.
2. `src/shared/orpc/orpc.middleware.ts` adds a request logger and opens the scope, or answers 401. Then oRPC validates
   the input with the contract schema.
3. `transport/student.router.ts` calls the use case with the scope and the input.
4. `application/create-student.use-case.ts` creates the entity and calls the port.
5. `infrastructure/student.drizzle.repository.ts` implements the port. Where a unique violation is possible, the
   repository turns it into a domain error, as in `group.drizzle.repository.ts`.
6. `application/mapper/student.mapper.ts` turns the entity into the DTO.
7. If something throws, `src/shared/orpc/orpc.error.ts` turns the `AppError` into the HTTP error from the contract. The
   client picks a text by the domain code from `student.error-code.ts`.

## Layers

`shared` is `packages/server/src/shared`, `contract` is `packages/contract`. ESLint enforces this table
(`eslint/boundaries.mjs`).

| Layer             | Responsibility                                   | May import                                                        |
| ----------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| `domain/`         | Entity, business rules, domain errors            | shared, contract                                                  |
| `application/`    | Use cases, ports, mappers, permission checks     | domain, shared, contract                                          |
| `infrastructure/` | Port implementations: Drizzle, external services | domain, application, shared, contract, database, libraries        |
| `transport/`      | Contract procedure to use case                   | application, shared, contract, `@orpc/server`                     |
| `student.api.ts`  | Wires the module; the only file others import    | all layers of this module, `*.api.ts` of others, shared, database |
| `src/app/`        | Wires modules together                           | `*.api.ts` of modules, shared, database, contract                 |

Web (`apps/web/src`): `app/` has the routes and is the only layer that may call the server, `module/<feature>/` has the
UI and imports only itself, `shared/`, the design system and the contract.

## Recipes

- **Transaction.** The use case gets `transaction` instead of a repository (`update-student.use-case.ts`), and
  `createStudentTransaction` builds the repositories on `tx`. Load what you change with `FOR UPDATE`.
- **Scope.** A use case gets `scope`: `workspace` is whose data is open, `actor` is who is signed in. They differ only for
  an admin in someone else's workspace. Limit every query by `workspace` and record `actor` as the author.
- **Role.** `requireWorkspaceRole(...)` after `authedMiddleware` says whose workspace fits the procedure
  (`student.router.ts`), and `adminMiddleware` lets only an admin in.
- **Admin log.** Put `authedMiddleware` on the whole router or on `os` before picking a procedure, never after
  `os.<procedure>`: there it runs after the validation and loses the target. It logs each call of an admin in someone
  else's workspace. The contract tells it what to write: declare `method: "GET"` on every read, and name the main ID of
  the input `id`. Without `id` the first field that ends with `Id` is the target.
- **Implicit change**, such as marking as read: do it only if `isOwnWorkspace(scope)`.
- **Ownership.** Check `canEdit<Feature>(scope, entity)` after loading. "Does not exist" and "not yours" give the same
  `NOT_FOUND`, so nobody can probe ids.
- **List and read.** Scope the query to the workspace and select DTO fields, without the entity. Order by `(createdAt, id)`,
  index both after the owner, take `createdAt` from `packages/database/src/columns.ts`, and use `src/shared/pagination`.
- **Unique value.** Put a constraint in the schema and catch it with `isUniqueViolation` (`group.drizzle.repository.ts`).
  A check before the insert does not survive parallel requests.
- **Entity.** Start with a plain type, as in `student.entity.ts`. Make it a class once it has rules of its own to protect.
- **Call another module.** The factory declares `modules: () => { billing: { api: BillingPortType } }`, and
  `application/port` declares the small port type. Call `modules()` on a request, not in the factory. See "Module
  assembly" in [architecture.md](plan/architecture.md#module-assembly).
- **Another module must change together with ours.** Publish an event of `src/shared/event` with our `tx`. The handlers of
  other modules run in the same transaction.
- **Live update of open tabs.** After the commit call `realtime.publish(channel, event)`, as `chat.notifier.ts` does. The
  page listens with `useUserChannel` (`use-live-chats.ts`), or `useChannel` for another channel: `onEvent` reacts to an
  event, which may arrive twice, and `onSync` loads what may have been missed. A module that owns a channel kind says who
  may listen in its `channels` field.
- **External services** (email, payments) are called after the commit, never inside a transaction: a rollback cannot
  unsend an email, and a slow call holds the locks.
- **Public procedure.** Leave out `authedMiddleware` and add the path to `PUBLIC_PROCEDURES` in
  `src/app/app.container.test.ts`. If only some procedures are public, put `authedMiddleware` before the input:
  `const authed = os.use(authedMiddleware)`.

## Build a feature

1. Contract: `packages/contract/src/<feature>/` with schema, permission, error codes and contract. The
   modules of the plan are already in `app.contract.ts`.
2. Database: `packages/database/src/schema/<feature>.schema.ts`, then `pnpm db:generate --name <feature>` and
   `pnpm db:migrate`.
3. Server: `src/module/<feature>/` with the same folders as `student`.
4. Fill `create<Feature>Module` in `<feature>.api.ts`. The modules of the plan are already wired in
   `src/app/app.container.ts`, only a new one is added there.
5. Write the use case test first, as in `student.test.ts`. Put every rule that must survive parallel requests into a
   database constraint.
6. UI: follow `apps/web/src/module/student/` and `apps/web/src/app/(main)/(app)/students/`: `(list)/page.tsx` and
   `(list)/layout.tsx` for a page, `layout.tsx` for the role. Write the texts, with one for every error code, in
   `apps/web/src/shared/i18n/messages/<feature>.{en,ru}.ts`, and send the errors a user can fix in a field to that field
   (`apps/web/src/module/homework/utils/homework-form.error.ts`).
7. E2E: copy the flows you need from `apps/web/e2e/student.spec.ts`, run `pnpm e2e` and look at the screenshots.
