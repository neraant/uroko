# Uroko development plan

- [SPEC.md](../../SPEC.md): numbered acceptance criteria.
- [architecture.md](architecture.md): modules, data, access, external services. Read it before any task.
- [decisions.md](decisions.md): what was decided and why.
- [deferred.md](deferred.md): what is left out of the first version.
- [tasks/](tasks): one file per task.

## How to use it

```bash
node scripts/plan.mjs
```

The command prints the waves of tasks, marks with `→` the ones ready to start and with `~` the ones that can start with a part, see [Starting early](#starting-early), and checks the plan: every criterion has a task that builds it and a task that verifies it, the numbers exist, the dependencies have no cycle. On an error it exits with code 1.

The header of a task:

| Field      | Meaning                                                                    |
| ---------- | -------------------------------------------------------------------------- |
| `status`   | `todo`, `done` or `deferred`                                               |
| `pr`       | the PR number, required for `done`                                         |
| `depends`  | tasks that must be in `master` before the start                            |
| `locks`    | what the task occupies. Two tasks that share a lock do not run in parallel |
| `criteria` | the criteria it covers, in full or in part                                 |

The "Areas" section lists files. A lock named after a module means its folders in all packages. A lock like `lesson-calendar` is one part of a module: it may run together with other parts and with the module's own lock. Such tasks both add lines to the contract, router, `api` and texts of the module, and the second one to merge keeps both. `db` means the schema and migrations, `server-app` means `packages/server/src/app` and the combined contract, `web-shell` means the navigation and shared layouts.

**Progress** is marked only in the task's own file: the last commit of the PR sets `status: done` and the PR number. There is no common checklist, so parallel PRs do not conflict.

## Stages

| Stage                | Tasks                                   | Result                                                        |
| -------------------- | --------------------------------------- | ------------------------------------------------------------- |
| 0. Foundation        | F01–F19                                 | Base, database schema, contracts, app shell, service adapters |
| 1. Access and people | A01–A05, S01–S02, N01, N03, P01–P06     | Accounts, files, notifications, students, groups              |
| 2. Schedule          | L01–L07                                 | Calendar, lessons, series, moves, attendance                  |
| 3. Communication     | H01–H03, B01–B07, C01–C09               | Chats, board, calls, recording                                |
| 4. Study and money   | W01–W04, M01–M05, G01–G03, D01–D02, N02 | Homework, payments, Google, dashboards, reminders             |
| 5. Service           | X01–X04, Z01–Z03, U01                   | Admin area, landing page, animations                          |
| 6. Verification      | V01, V02, V08                           | Every criterion checked in the app, README and report         |

Stages 1–5 overlap in time, the dependencies set the order. F08 and F09 come first: almost everything waits for them. After that start S01, L01, B01 and C01 first when there is a choice, the longest chains go through them.

## Process for one task

1. A branch from fresh `master`. Read `AGENTS.md`, `architecture.md` and the task file.
2. Implementation by `AGENTS.md`: first a test of the rule, then the layers, then e2e of the main flow.
3. `pnpm check`, `pnpm e2e`, screenshots, the `no-comments` skill.
4. A PR into `master` by the repository template, with criteria numbers and evidence.
5. No independent review. Tests replace it: Anton decided this on 2026-12-30, and it replaces step 6 of `AGENTS.md` and the review line of the PR template. Cover every criterion of the task:
   - e2e for each user flow and its important errors;
   - server tests for each business rule and each access right, including someone else's user;
   - unit tests for pure logic, such as dates, money and statuses.
6. Wait for the PR's CI to be green, merge, then look at `master` as described below. Anton allowed merging without waiting for a human in this project, this replaces step 7 of `AGENTS.md`.
7. Stop after the merge and do not take the next task. Say in a few short points what was done. At most 10 tasks run at once.

When to merge:

- The PR's own checks are green and the branch contains a recent `master`: merge `master` in again if it has since changed files that you touch. Do not wait for the CI run on `master` before merging.
- After merging look at the newest finished run on `master`. A later merge may cancel the run of yours.
- If `master` turns red, whoever merged last finds the cause among the merges since the last green run, then fixes it or reverts that PR.

A note that a later task needs goes into the file of that task, in the same PR. Of the task files, a thread reads only its own and those it refers to, so a note in a chat message does not reach it.

Before F01 the repository has no code and no CI. CI with two jobs (`check` and `e2e`) comes with the base.

### Repository and GitHub text

- Everything is in English: code, docs, commits, branches, PRs and reviews. The only Russian is the app's own `ru` locale and tests of it.
- Branch names have no `claude/` prefix, for example `feat/f02-service-ports`.
- PR descriptions have no "Requested by" line and no "Generated with Claude Code" line.

### Besides the criteria, a finished task

- works in EN and RU, on a phone and with a keyboard;
- shows loading, an empty list and an error;
- checks rights on the server and has a "someone else's user" test;
- gives an admin the same data through the workspace;
- writes no personal data to logs and analytics.

### Starting early

A task with the "Can start early" section begins before its dependencies are in `master` and merges after them.

- Until F08 is merged do not create or edit `*.contract.ts`, `*.router.ts`, `<module>.api.ts` and the container. Schemas, domain, use cases, repositories and web components are fine.
- `knip` fails on unused code. A test counts as use, and a component has to be shown on an existing page.
- Our own modules are never replaced with fakes. A use case that asks another module waits for F09. Events can be published on the bus in a test.
- When a dependency is only in an open PR, start from its branch and merge `master` after it is merged.

### Parallel PRs

- **Migrations** are made only by tasks with the `db` lock. If another task has to change a table after all, tell the coordinator first: migrations are merged strictly one at a time. On a conflict delete your migration, take `master` and generate it again.
- **`pnpm-lock.yaml`**: on a conflict take it from `master` and run `pnpm install`.
- **Shared files** (`app.container.ts`, `app.contract.ts`, navigation) are prepared by the foundation, see [Module assembly](architecture.md#module-assembly). A feature does not need to change them.
- **Security headers.** A route that needs its own `Content-Security-Policy` or `X-Frame-Options` must be left out of the `exceptRoutesWithOwnFrameHeaders` pattern in `apps/web/next.config.ts`, otherwise the config replaces them. The route must then set both headers itself, see F18.
- **Configs** of ESLint, TypeScript, knip, turbo and CI must not be changed, by `AGENTS.md`. The plan is made so that it is not needed.
- **CI time.** Each CI job has a limit of 15 minutes. Check in e2e what a user does on the screen, and rules with many cases in server tests, which are faster. If e2e gets close to 12 minutes, tell Anton: only Anton can split it, because that is a CI change.

## Executor environment

Docker Hub is closed in the cloud container, so `pnpm db:start` cannot pull images. Checked on 2026-12-24: the factory-starter base passes `pnpm check` and `pnpm e2e` with the replacements below.

**Postgres.** Local version 16 on the same port:

```bash
PG=/usr/lib/postgresql/16/bin
mkdir -p /var/tmp/pg && chown postgres /var/tmp/pg
echo postgres > /var/tmp/pg/pw && chmod 644 /var/tmp/pg/pw
su postgres -c "$PG/initdb -D /var/tmp/pg/data -U postgres --pwfile=/var/tmp/pg/pw -A scram-sha-256"
su postgres -c "$PG/pg_ctl -w -D /var/tmp/pg/data -o '-p 54329 -k /var/tmp/pg' -l /var/tmp/pg/log start"
PGPASSWORD=postgres createdb -h localhost -p 54329 -U postgres app
```

Postgres and LiveKit stop when the container has been idle. Run the `pg_ctl` command and the `livekit-server` command again, the data and the build stay.

**Playwright.** The container has a different browser version, so the path is set explicitly (F01 adds support):

```bash
PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm e2e --trace off
```

Do not run `pnpm check` and `pnpm e2e` at the same time: the tests can time out.

**LiveKit.** The server tests need it on port 7880. The server is built from sources from the Go module proxy in about a minute and a half:

```bash
mkdir -p /var/tmp/livekit && cd /var/tmp/livekit
curl -sSO https://proxy.golang.org/github.com/livekit/livekit-server/@v/v1.14.1.zip && unzip -q v1.14.1.zip
cd github.com/livekit/livekit-server@v1.14.1 && go build -o /var/tmp/livekit/livekit-server ./cmd/server
LIVEKIT_CONFIG='{ rtc: { udp_port: 7882 }, room: { auto_create: false }, token_revocation: { enabled: true } }' \
  nohup /var/tmp/livekit/livekit-server --dev --bind 0.0.0.0 --node-ip "$(hostname -I | awk '{print $1}')" > /var/tmp/livekit/log 2>&1 &
```

Outside Docker `--node-ip` must be the machine's own address: with `127.0.0.1` the browser does not connect. The dev keys are public, so run it like this only in an isolated container.

**Redis.** The container has `redis-server`: use it to check the live adapter from F13.
