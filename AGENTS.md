# Project guide

## Where code goes

- `apps/web`: Next.js. `src/app` routes only (`src/app/_server` is the only code that calls the server app), `src/module/<feature>` feature UI, `src/shared` cross-feature code, `e2e/` user flows.
- `packages/contract`: zod schemas, oRPC contracts and permission checks shared by client and server. `app.contract.ts` combines the contracts.
- `packages/server`: `src/module/<feature>/{domain,application,infrastructure,transport}` and `<feature>.api.ts`. `src/shared` is cross-module code. `src/app/app.container.ts` is the only place where modules are wired.
- `packages/database`: Drizzle schema in `src/schema`, SQL in `migrations/`.
- `packages/design-system`: UI kit on Base UI. Use it before writing a new component.

Copy the pattern of `packages/server/src/module/example`; its `README.md` explains each layer. If it has been deleted, copy the newest module.

## Building a feature

1. Write numbered acceptance criteria in `SPEC.md`. If the requirements are unclear, use the `grilling` skill.
2. Contract, then domain and use case with its test (`tdd` skill), then repository, transport, UI.
3. Cover the main user flow in `apps/web/e2e` and look at the screenshots (`verify` skill).
4. Run `pnpm check` and `pnpm e2e`.
5. Run the `no-comments` skill on the diff.
6. Run the `correctness-review` and `security-review` agents and fix real findings.
7. Open a PR with the evidence. A human reviews and merges it.

## Pages

Copy `apps/web/src/app/(main)/(app)/examples`.

- Every `page.tsx` is `"use client"`. Only a public landing page may be a server component.
- Data comes from `useSuspenseQuery` or `useSuspenseInfiniteQuery`, in a component under `<Suspense>`. Not `useQuery` with `isPending`, and no data in page props.
- Such a component calls `use(browser())` first: it needs the session cookie, so it renders only in the browser, and the server sends the skeleton.
- The skeleton lives in the file of its component, below it: `function InvoiceListSkeleton()`, then `InvoiceList.Skeleton = InvoiceListSkeleton`. The page passes `<InvoiceList.Skeleton />` as the `fallback`.
- `metadata` lives in the segment's `layout.tsx`, which stays on the server: `return pageTitle(t("title"))`.
- A section for one role calls `requireRole` in its `layout.tsx`. Menu items are in `src/shared/navigation`.
- Pages for signed-in users go in `src/app/(main)/(app)`: its layout checks the session.
- Navigate with `useRouter` or `Link`, not `window.location`. After sign-in or sign-out call `useSessionChange()`.

## Texts and formats

- Interface texts live in `apps/web/src/shared/i18n/messages/<module>.{en,ru}.ts` and are read with `useTranslations("<module>")`, or `getTranslations` in a layout. No literal texts in components. Russian uses the formal "you".
- Every error code a user can meet has a text under `errors` in its module's file. `useErrorMessage()` finds it by the code.
- Form schemas carry no messages: pass `{ error: useIssueText() }` to `zodResolver`.
- Dates: `useFormatter().dateTime(value, "date" | "time" | "dateTime")`. Money: `formatMoney` in `packages/contract/src/shared/money.format.ts`.

## Commands

- `pnpm bootstrap`: first run. Creates `.env.local`, starts Postgres and LiveKit in Docker, migrates, seeds.
- `pnpm check`: format, lint, knip, typecheck, tests, missing migrations. Same as CI and pre-push. Needs `pnpm db:start`.
- `pnpm e2e`: Playwright with its own server and database; does not touch dev.
- `pnpm db:generate --name <name>` after a schema change, read the SQL, then `pnpm db:migrate`.
- `pnpm db:seed`: local users and sample data, from `packages/database/scripts/seed.ts`. Safe to repeat.
- `pnpm db:reset`: wipes the local dev database, then migrates and seeds it.

## Rules

Add a rule with `/correct` only after a real mistake.

| Rule                                                              | Enforced by                             |
| ----------------------------------------------------------------- | --------------------------------------- |
| Fix the cause of a failed check; never edit its config            | deny rules in `.claude/settings.json`   |
| Test use cases on real Postgres; never mock the db or our modules | ESLint bans `vi.mock`; the rest is docs |
| Never edit a migration that has been merged                       | docs only                               |
