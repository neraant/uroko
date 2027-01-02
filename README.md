# Uroko

Everything a tutor needs in one place: students, schedule, online lessons with a whiteboard, homework and payment tracking. Available in English and Russian.

- [SPEC.md](SPEC.md): acceptance criteria.
- [docs/plan](docs/plan/README.md): development plan, architecture, decisions and progress.
- [AGENTS.md](AGENTS.md): rules for agents and everyone who writes code here.
- [docs/module-guide.md](docs/module-guide.md): how a feature is built, on the `student` module.

Run `node scripts/plan.mjs` to see what is done.

Stack: Next.js 16, oRPC, zod, Better Auth, Drizzle, Postgres, Playwright, Turborepo.

## Run it

You need Node 22.22+, pnpm 10 and Docker.

```bash
pnpm bootstrap # dependencies, .env.local, Postgres and LiveKit in Docker, migrations, seeds
pnpm --filter @workspace/web exec playwright install chromium
pnpm dev # http://localhost:3000
```

`pnpm db:seed` creates these accounts, only in a local database. The password is always `password123`, and a repeated seed resets it.

| Email                                          | Role                            |
| ---------------------------------------------- | ------------------------------- |
| `admin@example.com`                            | admin                           |
| `tutor@example.com`, `tutor2@example.com`      | tutors                          |
| `student@example.com`                          | student of both tutors          |
| `student2@example.com`, `student3@example.com` | students of `tutor@example.com` |

Postgres listens on port 54329, LiveKit on 7880, 7881 and 7882 (UDP), all on `127.0.0.1` only.

[AGENTS.md](AGENTS.md#commands) lists the other commands. [docs/plan](docs/plan/README.md) explains how to work without Docker.

## Environment variables

`pnpm bootstrap` creates `.env.local` from [.env.example](.env.example) and generates the secret.

The app checks them at start: it lists the variables that are missing or wrong and exits. An empty value counts as not set. [.env.example](.env.example) says where to get each key.

| Variable                                                                 | Required       | Value                                                                    |
| ------------------------------------------------------------------------ | -------------- | ------------------------------------------------------------------------ |
| `DATABASE_URL`                                                           | yes            | Postgres URL. On Vercel, the pooled one                                  |
| `BETTER_AUTH_SECRET`                                                     | yes            | Signs sessions, at least 32 characters: `openssl rand -hex 32`           |
| `BETTER_AUTH_URL`                                                        | yes            | Public URL of the app                                                    |
| `EXTERNAL_SERVICES`                                                      | no             | `dev` or `live`, see below                                               |
| `SUPPORT_EMAIL`                                                          | with `live`    | Address for user questions                                               |
| `BREVO_API_KEY`, `EMAIL_FROM`                                            | with `live`    | Email                                                                    |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` | with `live`    | Files                                                                    |
| `R2_JURISDICTION`                                                        | no             | `eu` if the R2 bucket is in the EU jurisdiction                          |
| `REDIS_URL`                                                              | with `live`    | Realtime updates                                                         |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`                   | with `live`    | Video calls                                                              |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                               | with `live`    | Google sign-in, Calendar, Meet                                           |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`                               | with `live`    | Background jobs                                                          |
| `POSTHOG_KEY`, `POSTHOG_HOST`                                            | with `live`    | Analytics                                                                |
| `DATABASE_URL_UNPOOLED`                                                  | for deploys    | Direct URL of the same database, for migrations                          |
| `MIGRATE_ON_BUILD`                                                       | no             | `1` runs migrations before each Vercel build                             |
| `DEV_DATA_DIR`                                                           | no             | Where `dev` services keep files, relative to `apps/web`. Default `.data` |
| `AUTH_RATE_LIMIT`                                                        | no, tests only | `off` disables the sign-in rate limit. Refused with `live`               |

`EXTERNAL_SERVICES=dev` replaces every external service with a local one, no keys needed. `live` uses the real ones and requires all their variables, except `R2_JURISDICTION`. Without it, `NODE_ENV=production` means `live` and anything else means `dev`. With `dev`, emails land in the mailbox at [/dev/mail](http://localhost:3000/dev/mail). In production `dev` is refused on Vercel and anywhere `BETTER_AUTH_URL` is not on localhost.

Put local values into `.env.local`: Turborepo does not pass most of these variables from the shell to `pnpm dev`.

### Google

In the OAuth client add two authorized redirect URIs with the address of the app from `BETTER_AUTH_URL`: `/api/auth/callback/google` for signing in and `/api/google/callback` for the calendar.

### Files in Cloudflare R2

1. Create a bucket for each environment. Leave public access off. If you specify the European Union jurisdiction, set `R2_JURISDICTION=eu`: those buckets have another address, and without it uploads fail with a CORS error even when the policy is right. The app does not support other jurisdictions.
2. Create an API token with the "Object Read & Write" permission for this bucket only. It gives the access key ID and the secret.
3. In the bucket's settings add this CORS policy with the address of the app from `BETTER_AUTH_URL`, without a slash at the end. Browsers upload and read files directly, and without the policy uploads fail.

```json
[
  {
    "AllowedOrigins": ["https://uroko.example.com"],
    "AllowedMethods": ["GET", "PUT"],
    "AllowedHeaders": ["content-type", "if-none-match", "range"],
    "ExposeHeaders": ["accept-ranges", "content-length", "content-range", "etag"],
    "MaxAgeSeconds": 3600
  }
]
```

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

A push to `staging` or `production` deploys through [deploy.yml](.github/workflows/deploy.yml); `master` deploys nothing. The repository is not connected to Vercel, and `apps/web/vercel.json` turns off Vercel's own Git deploys in case it ever is.

| Branch       | Vercel environment | Address                          | Database (Neon, Frankfurt) |
| ------------ | ------------------ | -------------------------------- | -------------------------- |
| `staging`    | Preview            | https://uroko-staging.vercel.app | `uroko-staging`            |
| `production` | Production         | https://uroko-app.vercel.app     | `uroko-production`         |

Functions run in Frankfurt (`fra1`). Vercel makes the first deployment of a project the production one, so deploy `production` before `staging`.

The workflow needs three GitHub Actions secrets:

| Secret                      | Value                                                                    |
| --------------------------- | ------------------------------------------------------------------------ |
| `UROKO_VERCEL_ACCESS_TOKEN` | Access token from https://vercel.com/account/settings/tokens             |
| `VERCEL_ORG_ID`             | `orgId` in `.vercel/project.json` after `vercel link` in the root folder |
| `VERCEL_PROJECT_ID`         | `projectId` in the same file                                             |

Neon sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `MIGRATE_ON_BUILD` are set in Vercel. Add every variable marked `with live` above twice, for Production and for Preview, with different values: `vercel env add <name> --environment production`. A new value works from the next deploy.

Staging is behind Vercel Deployment Protection: only people with access to the Vercel project can open it, and webhooks do not get through.

### LiveKit Cloud

Create a separate project for each environment at https://cloud.livekit.io. In its settings:

1. Create an API key and copy the URL, the key and the secret into `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`.
2. Add a webhook with the address `<BETTER_AUTH_URL>/api/livekit` and the same API key as its signing key. With another key every event is refused.
3. Turn off automatic room creation. Otherwise someone who still has a valid token can reopen a closed call.

### Inngest

Create a separate environment for staging at https://app.inngest.com. For each environment:

1. Copy the event key and the signing key into `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY`.
2. After the first deploy sync the app: "Apps", then "Sync new app" with the address `<BETTER_AUTH_URL>/api/inngest`. Sync it again when a release changes the background functions, or install the Inngest integration for Vercel, which does it after every deploy. An unsigned `curl -X PUT` is refused on purpose.
3. If Vercel Deployment Protection covers that address, allow Inngest through it, otherwise no background work runs.

### Release

To release, merge `master` into `staging`, check it, then merge `staging` into `production`.

Without `MIGRATE_ON_BUILD`, run `pnpm db:migrate` with the variables of that environment before the deploy. It prints the database it changes. With `MIGRATE_ON_BUILD`, a failed migration stops the deploy, but a migration stays applied if the build fails after it.

Either way the previous version must work with the new schema: add first, remove in a later release. Do not put production URLs in `.env.local`, and do not copy personal data from production to staging.
