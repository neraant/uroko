# Uroko

Everything a tutor needs in one place: students, schedule, online lessons with a whiteboard, homework and payment tracking. Available in English and Russian.

- [SPEC.md](SPEC.md): acceptance criteria.
- [docs/plan](docs/plan/README.md): development plan, architecture, decisions and progress.
- [AGENTS.md](AGENTS.md): rules for agents and everyone who writes code here.

The repository now holds the application base: password sign-in and a sample feature, `example`. Run `node scripts/plan.mjs` to see what is done.

Stack: Next.js 16, oRPC, zod, Better Auth, Drizzle, Postgres, Playwright, Turborepo.

## Run it

You need Node 22.13+, pnpm 10 and Docker.

```bash
pnpm bootstrap # dependencies, .env.local, Postgres on port 54329, migrations, seeds
pnpm --filter @workspace/web exec playwright install chromium
pnpm dev # http://localhost:3000
```

`pnpm db:seed` creates these accounts, only in a local database. The password is always `password123`, and a repeated seed resets it.

| Email                                         | Role                               |
| --------------------------------------------- | ---------------------------------- |
| `admin@example.com`                           | admin                              |
| `tutor@example.com`, `tutor2@example.com`     | tutors                             |
| `student@example.com`                         | student of both tutors             |
| `student2@example.com`, `student3@example.com` | students of `tutor@example.com`   |

[AGENTS.md](AGENTS.md#commands) lists the other commands. [docs/plan](docs/plan/README.md) explains how to work without Docker.

## Environment variables

`pnpm bootstrap` creates `.env.local` from [.env.example](.env.example) and generates the secret.

| Variable                | Required       | Value                                                                                                       |
| ----------------------- | -------------- | ----------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | yes            | Postgres URL. On Vercel, the pooled one                                                                     |
| `BETTER_AUTH_SECRET`    | yes            | Signs sessions, at least 32 characters: `openssl rand -hex 32`                                              |
| `BETTER_AUTH_URL`       | yes            | Public URL of the app. On Vercel a missing value falls back to the `*.vercel.app` address, so always set it |
| `DATABASE_URL_UNPOOLED` | for deploys    | Direct URL of the same database, for migrations                                                             |
| `MIGRATE_ON_BUILD`      | no             | `1` runs migrations before each Vercel build                                                                |
| `AUTH_RATE_LIMIT`       | no, tests only | `off` disables the sign-in rate limit                                                                       |

The tests do not read `.env.local`. Set these in the shell, for example `PLAYWRIGHT_CHROMIUM_PATH=/path/to/chromium pnpm e2e`:

| Variable                   | Value                                                    |
| -------------------------- | -------------------------------------------------------- |
| `TEST_DATABASE_URL`        | Postgres server for tests, if it is not on port 54329    |
| `PLAYWRIGHT_CHROMIUM_PATH` | An installed Chromium to use instead of Playwright's own |

## Structure

```text
apps/web                 Next.js app: routes, feature UI, e2e tests
packages/contract        schemas, API contracts and permissions shared by client and server
packages/server          business logic in modules: domain, application, infrastructure, transport
packages/database        Drizzle schema, migrations, database clients
packages/design-system   UI kit
docs/plan                development plan
.claude                  skills, review agents, stop hook, permissions
```

## Checks

- `pnpm check`: format, lint, knip, types, tests, missing migrations. The pre-push hook runs it too.
- `pnpm e2e`: Playwright with its own server and database.

CI runs both on every pull request and on `master`.

## Deploy

Only the `staging` and `production` branches deploy; `apps/web/vercel.json` turns the others off. Vercel is not set up yet. When it is time:

1. Create both branches from `master` and protect them on GitHub.
2. Create a Vercel project with the root directory `apps/web`, connect the repository and set the production branch to `production`. `staging` then deploys to the Preview environment.
3. Create two separate Postgres databases, for example two Neon projects.
4. Set `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and optionally `MIGRATE_ON_BUILD` twice, for Production and for Preview (branch `staging`), with different values. With a shared secret, staging could sign production cookies.

To release, merge `master` into `staging`, check it, then merge `staging` into `production`.

Without `MIGRATE_ON_BUILD`, run `pnpm db:migrate` with the variables of that environment before the deploy. It prints the database it changes. With `MIGRATE_ON_BUILD`, a failed migration stops the deploy, but a migration stays applied if the build fails after it.

Either way the previous version must work with the new schema: add first, remove in a later release. Do not put production URLs in `.env.local`, and do not copy personal data from production to staging.
