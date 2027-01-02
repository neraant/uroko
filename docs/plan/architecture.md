# Architecture

One Next.js app on Vercel and Postgres. The code is split into modules by the rules of `AGENTS.md`. Uroko has no servers of its own, LiveKit holds the persistent video connections.

## Modules

| Module         | Responsible for                                  | Tasks         |
| -------------- | ------------------------------------------------ | ------------- |
| `auth`         | sign-in, sessions, roles, second factor          | F07, A01, A02 |
| `profile`      | profile, tutor settings, account deletion        | A03–A05       |
| `student`      | card, notes, archive, link to an account         | P01, P04, P06 |
| `group`        | groups and members                               | P02           |
| `invitation`   | invitations and disconnecting                    | P03           |
| `lesson`       | lessons, series, busy time, requests, attendance | L01–L07       |
| `file`         | upload, access, viewing, space                   | S01, S02, P05 |
| `chat`         | chats and materials                              | H01–H03       |
| `board`        | boards, templates, drawing rights                | B01–B07       |
| `call`         | joining, room, moderation, workspace             | C01–C05, C08  |
| `recording`    | capture, assembly, access, retention             | C06, C07, C09 |
| `google`       | connection, sync, busy time, Meet                | G01–G03       |
| `homework`     | assignments, submission, review, annotations     | W01–W04       |
| `billing`      | charges, payments, packages                      | M01–M05       |
| `dashboard`    | summaries, no tables of its own                  | D01, D02      |
| `notification` | notification center, emails, reminders           | N01–N03       |
| `admin`        | users, overview, log                             | X01–X04       |
| `outbox`       | event queue and sweep, server only               | F10           |
| `landing`      | landing and legal pages, web only                | Z01, Z03      |
| `analytics`    | funnel events                                    | Z02           |

A module owns its tables. Others reach it through `<module>.api.ts`. In web, modules do not import each other: a screen made of several modules is assembled by the page in `src/app`.

### Module assembly

Only the foundation edits the container. The factory of every module returns the same set from the start, and a feature fills it inside its own folder:

| Field        | What it is                                                   |
| ------------ | ------------------------------------------------------------ |
| `api`        | functions for other modules                                  |
| `router`     | contract procedures                                          |
| `events`     | handlers of bus events                                       |
| `outbox`     | handlers of queue rows by kind                               |
| `sweep`      | sweep steps                                                  |
| `fileAccess` | who may open a file attached to this module's objects        |
| `channels`   | who may listen to this module's channel                      |
| `deletion`   | what is lost when a user is deleted and what to do before it |

The types are in `packages/server/src/shared/module/app.module.ts`. `app.container.ts` registers `outbox`, `sweep` and `events`. The modules `file` and `profile` read `fileAccess` and `deletion` of the others themselves.

Every factory gets the same object, and a feature declares only the parts it needs, so the container does not change:

| Part                       | What it is                                                                     |
| -------------------------- | ------------------------------------------------------------------------------ |
| `db`, `logger`, `services` | the database, the log and the ports of all external services                   |
| `config`                   | `secret` and `baseUrl` of the app                                              |
| `outbox`                   | `outbox.bindTo(tx)` gives the queue inside a transaction                       |
| `publish`                  | `publish(tx, event)` sends a bus event                                         |
| `modules`                  | a function that returns all modules. Call it on a request, not during assembly |

`student` and `billing` need each other like this, each with a small type of its own:

```ts
type StudentModuleDepsType = {
  db: DatabaseType;
  modules: () => { billing: { api: BillingPortType } };
};

export function createStudentModule({ db, modules }: StudentModuleDepsType) {
  const listDebts: BillingPortType["listDebts"] = (tutorId) => modules().billing.api.listDebts(tutorId);
```

Never take the type of another module's factory or `api` here: two modules that do it to each other make TypeScript infer a circular type. A function that the other module does not have yet fails the typecheck, so add it there first. A module that collects a list from all others declares `modules: () => Record<string, { fileAccess: Record<string, AccessCheckType> }>`.

Routes in `apps/web` reach a module through `getApp().modules.<name>.api`.

### Links between modules

- **An answer is needed now**: a call to the other module's API through a port.
- **The other module must change together with ours**: an event of the transactional bus. The handler works in the same transaction, and a failure rolls everything back. This is how a lesson creates a charge and a group changes future lessons.
- **Email, Google and everything external**: a row in `outbox` in the same transaction, executed after the commit.

Bus events: `student.connected`, `student.disconnected`, `student.archived`, `student.restored`, `group.created`, `group.memberAdded`, `group.memberRemoved`, `lesson.changed`, `lesson.cancelled`, `lesson.completed`, `lesson.corrected`, `user.blocked`.

## Access and the admin role

A call has two parties:

- `actor`: who is signed in;
- `workspace`: whose data is open. For a tutor and a student it is always themselves. An admin chooses a user, and the client sends the ID in the `x-uroko-workspace` header. If `actor` is not an admin, the header is rejected.

Use cases limit queries by `workspace` and record `actor` as the author of a change. So all screens work for an admin without a separate copy, and each of the admin's calls in someone else's workspace goes into `admin_log`. Files, the realtime channel and joining a call take the workspace as an address parameter and check it the same way.

Implicit changes are off for an admin: opening someone else's chat does not mark it as read.

"Does not exist" and "belongs to someone else" give the same answer, `NOT_FOUND`.

A student gets access through the `student.user_id` link. The link has three states: active, archived (the past, read only), disconnected (no access).

## Data

All money is an integer in minor units and a currency code. All moments are `timestamptz`. A time zone is stored as an IANA name.

**F05**

| Table                | Main content                                                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `user` and others    | Better Auth tables, role `tutor`, `student` or `admin`, blocking, second factor, `last_seen_at`                                                |
| `profile`            | language, time zone, photo, anonymous analytics ID                                                                                             |
| `tutor_settings`     | default currency, duration and price                                                                                                           |
| `student`            | owning tutor, contacts, payer, notes, price, currency, `user_id`, archive, disconnection. Unique: tutor + `user_id`                            |
| `invitation`         | card, email, token hash, expiry, revocation, acceptance. One valid per card                                                                    |
| `group`              | owner, name, subject, price and currency                                                                                                       |
| `group_member`       | group + student are unique, personal price                                                                                                     |
| `lesson_series`      | rule, time zone, start, end, the date up to which lessons exist, and a lesson template: student or group, time, duration, format, price, topic |
| `lesson`             | tutor, student or group, time, format, status, topic, plan, summary, Meet link. Unique: series + original date                                 |
| `lesson_participant` | lesson + student are unique, price and currency, attendance                                                                                    |
| `reschedule_request` | lesson, student, suggested time, answer. One active per pair                                                                                   |
| `busy_slot`          | personal busy time                                                                                                                             |
| `charge`             | student, kind (lesson, manual, package), amount, currency, discount, the package the lesson was taken from. Lesson + student are unique        |
| `payment`            | amount, date, method, comment, soft deletion                                                                                                   |
| `payment_revision`   | previous values, who changed them and when                                                                                                     |
| `lesson_package`     | student, number of lessons, price                                                                                                              |

**F06**

| Table                                            | Main content                                                                                                                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `file`                                           | owner of the space, storage key, name, type, size, upload state                                                                                                      |
| `file_link`                                      | a file and what it is attached to: message, lesson, homework, work, submitted version, review, board, profile photo                                                  |
| `chat`, `chat_member`, `message`, `message_link` | direct or group chat, last read, reply, edit, deletion, pin                                                                                                          |
| `board`, `board_update`                          | Yjs document: compacted state and the log of changes                                                                                                                 |
| `lesson_board`, `board_permission`               | a board in a lesson and whether it is open to students; who may draw. A student's copy of a homework board has `work_id`                                             |
| `call_session`, `call_removal`                   | start, end, when the tutor left, one active per lesson, its ID is the room name; who was removed from the call                                                       |
| `recording`                                      | lesson, state, `is_incomplete`, error, whether it is open to students, duration, deletion date. One in the `recording` state per lesson                              |
| `recording_segment`                              | recording, order, tab ID, format, duration, last chunk number, time of the last chunk; assembly: upload ID, parts with ETags, next chunk and byte offset, final file |
| `recording_chunk`                                | segment + number are unique, storage key, size, duration                                                                                                             |
| `homework`, `homework_work`, `homework_version`  | an assignment or a library template, each student's work, immutable submission versions with the saved board                                                         |
| `homework_review`, `homework_annotation`         | comment, grade, annotation layer                                                                                                                                     |
| `notification`, `notification_preference`        | an event for a recipient with a unique key and the student's card, emails turned off                                                                                 |
| `google_connection`, `google_event`              | encrypted tokens, calendar, state; a lesson and its event                                                                                                            |
| `outbox`                                         | kind, data, when to run, optional unique key, `locked_until`, attempts, result                                                                                       |
| `admin_log`                                      | admin, workspace, action, target, time. IDs and names without foreign keys. Append only                                                                              |

## Routes

| Address                                                                                                                            | For whom                       |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `/en`, `/ru`, `/<language>/{privacy,terms,contacts}`                                                                               | everyone, `/` picks a language |
| `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/invite/…`                                                         | signed out                     |
| `/dashboard`                                                                                                                       | tutor and student              |
| `/students`, `/students/[id]/{lessons,homework,payments,files,notes}`                                                              | tutor                          |
| `/groups`, `/groups/[id]`                                                                                                          | tutor                          |
| `/calendar`, `/lessons/[id]`, `/lessons/[id]/call`                                                                                 | tutor and student              |
| `/chats`, `/chats/[id]`                                                                                                            | tutor and student              |
| `/boards`, `/boards/templates`, `/boards/[id]`                                                                                     | library: tutor                 |
| `/homework`, `/homework/new`, `/homework/[id]`, `/homework/[id]/edit`, `/homework/drafts`, `/homework/library`, `/homework/review` | review: tutor                  |
| `/payments`                                                                                                                        | overview or own balance        |
| `/settings/{profile,teaching,notifications,google,storage,account}`                                                                | by role                        |
| `/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/log`                                                                        | admin                          |
| `/dev/mail`, `/dev/google`                                                                                                         | only with dev adapters         |

`/` sends a signed-in user to `/dashboard` or `/admin` and everyone else to the landing page in their language. `/students/[id]` opens the lessons tab, `/settings` opens the profile.

In `apps/web/src/app`:

| Folder                | What it is                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------- |
| `(main)`              | the root layout of the whole app: language from the cookie, theme, queries               |
| `(main)/(app)`        | screens with the menu, only for signed-in users                                          |
| `(main)/(fullscreen)` | the call: signed-in users, no menu                                                       |
| `(main)/(auth)`       | sign-in and the like, a signed-in user is sent home                                      |
| `(main)/invite`       | works for signed-in users too: an invitation can add one more tutor to an account        |
| `(public)`            | the landing page with its own root layout. There is no `app/layout.tsx`, so it is static |

A section for one role calls `requireRole` in its layout, an admin always passes. This only hides the screen: the API checks the rights to the data.

## External services

Each service is a folder in `packages/server/src/shared/service/`: a port, a dev adapter, a live adapter. Modules see only the port.

`EXTERNAL_SERVICES` picks the adapters for all services at once: `dev` or `live`. Without it `dev` applies in development and `live` applies with `NODE_ENV=production`. With `live` the app checks all variables at start, lists the missing ones and exits. On Vercel the value `dev` is forbidden.

| Port        | Dev adapter                            | Live                   | Variables                                                                                            |
| ----------- | -------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------- |
| `email`     | `.data/mail` and the `/dev/mail` page  | Brevo                  | `BREVO_API_KEY`, `EMAIL_FROM`                                                                        |
| `storage`   | `.data/files`                          | Cloudflare R2          | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, optional `R2_JURISDICTION` |
| `realtime`  | inside the process                     | Redis (Upstash)        | `REDIS_URL`                                                                                          |
| `video`     | local LiveKit                          | LiveKit Cloud          | `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`                                               |
| `google`    | the `/dev/google` page, `.data/google` | Google OAuth, Calendar | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                                                           |
| `job`       | polling in the process                 | Inngest                | `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`                                                           |
| `analytics` | `.data/analytics.jsonl`                | PostHog                | `POSTHOG_KEY`, `POSTHOG_HOST`                                                                        |

Besides them: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SUPPORT_EMAIL`. There are no `NEXT_PUBLIC_*` variables: the server hands out public values, otherwise they freeze at build time.

`storage` also has multipart upload (create, upload a part, complete, abort) and reads an object as a stream. `video` has no recording, see [Call recording](#call-recording).

## Files

1. **Upload.** `useFileUploads` and `FileUploader` from `apps/web/src/shared/file/` send the files to the storage and give their IDs. The form sends the IDs to its own module.
2. **Attaching.** The module checks that the target may be changed, locks it and calls `modules().file.api.bindTo(tx).replaceFiles(scope, { target, spaceOwnerId, fileIds })` in the same transaction. `spaceOwnerId` is the tutor of the target. The call replaces the whole list and refuses files the user may not attach. `listFiles` reads the files for a DTO, `copyFiles` is for copies made by the server: it also replaces the list and checks no access.
3. **Access.** The module describes its targets in `fileAccess` under the names from `FileTarget` in `packages/server/src/shared/file/file.port.ts`. A check gets the scope, the ID of the target and a transaction. It checks `workspace` and reads through that transaction, because the target may not be committed yet. A target that nobody describes is closed.
4. **Opening.** `getFileUrl(id)` gives `/api/files/<id>`. Each request checks access and redirects to a storage link valid for 60 seconds.
5. **Deleting.** Removing the link is enough. The sweep deletes files that have no links and are older than a day.

## Background work

1. **`outbox`.** A use case adds a row in its own transaction. After the commit the `job` port asks to process the queue, the use case does not have to. The handler claims a row briefly, closes the transaction, makes the external call and saves the result. A row may have a time before which it must not be taken: the port wakes the handler at that time, or the last sweep before it does if that is more than 30 minutes away.
2. **Sweep.** Lessons that ended, reminders, extending series, recording retention, stuck `outbox` rows, abandoned uploads. Every step can be repeated safely.

The sweep runs every 30 minutes and wakes up exactly when something is due. Each step provides `run(now)` and `nextDue(after, until)`. After a run the sweep asks the steps what is due in the next 30 minutes and schedules a wake-up for the earliest of those times, and that run schedules the next one. So a lesson becomes completed at its end time, not at the next half hour.

A use case that creates or moves something with a due time calls `rescheduleSweep()` from the `outbox` API in its transaction. It does not know who needs the time: a new lesson also has reminders, a new message has an unread email. After the commit all steps are asked for `nextDue` again, and a wake-up is planned only if none is planned for that minute or earlier. A wake-up is an `outbox` row of kind `sweep` with a unique key made of the minute, so many messages do not create many runs.

A long job works in slices: a handler may answer "continue", which is not a failed attempt, and the next slice starts as a separate run. Long kinds do not share a run with emails. A claim lasts a minute longer than a run can, so an expired claim always means that the process is gone.

The state lives in Postgres. Inngest only wakes the handler, so the rules are the same locally and in production, and the next sweep catches up on a missed run. Nothing in production queries the database on a short timer: that would keep it awake around the clock, see D-29.

## Realtime

Down: one SSE connection per tab, `/api/realtime`, channels `user:<id>`, `chat:<id>`, `board:<id>`, `lesson:<id>`. Up: ordinary API calls. The server saves first and publishes after. After reconnecting the client requests the current state, so a lost event does not lose data.

- **Server** (`packages/server/src/shared/realtime`): the module's `channels` field decides who may listen. The check runs on connecting and again after `announceAccessChange(realtime, userId)`, which a module calls once a change of rights is committed. Events that arrive during the check wait for its result.
- **Browser** (`apps/web/src/shared/realtime`): `useChannel(channel, { onEvent, onSync })`, and `useUserChannel` for the channel of the open workspace. `onSync` runs when the channel is connected, when events may have been missed and when access has changed, and loads the current state with an ordinary request.
- The set of channels is part of the address, so a new channel means a new connection. The old one works until the new one is ready. An event may arrive twice.

A tab hidden for more than a minute closes the connection, except during a call, and refreshes when it is visible again.

The board sends Yjs changes in batches every 250 ms, at most 4 requests per second. The cursor travels in the same request. Without drawing it is sent only while it moves and only when someone else is on the board. Cursors are not saved. The server keeps no list of who is on a board: a tab that opens it asks, every other tab answers with its cursor, and after 30 seconds of silence the next movement asks again.

An image is uploaded like any other file, then `board.addImage` attaches it to the board, and only after that the document gets an element with the ID of the file.

## Call recording

The tutor's browser records the call, the reasons are in D-28. No recording server is needed, and it works the same with dev and live adapters.

1. **Capture.** A canvas shows the participants, or the shared screen with small tiles. Web Audio mixes everyone's sound. `MediaRecorder` turns this into a stream of about 600 kbit/s of video and 64 kbit/s of audio, roughly 300 MB per hour. A timer in a Worker drives the canvas, because `requestAnimationFrame` stops in a hidden tab. While recording, LiveKit must not pause video in a hidden tab (`pauseVideoInBackground: false`), and recorded tracks stay enabled even when their tile is not on the screen.
2. **Upload.** Every 10 seconds a chunk goes straight to the storage by a temporary link as a numbered object. It stays in IndexedDB until the upload is confirmed. On stop the browser sends the last chunk and then "segment finished, last chunk is N". "End for everyone" stops the recorder and sends this before closing the room.
3. **Interruption.** Participants' browsers show "recording interrupted" when no chunk event has arrived in the `lesson:<id>` channel for 60 seconds. The server does not track this minute.
4. **Return.** After a reload or a return to the call within its 10 minutes the browser sends what was left and continues the same recording with a new segment. A segment belongs to one browser tab: only it gets upload links.
5. **Assembly.** An `outbox` job joins the chunks of each segment into one file with a multipart upload. A finished segment is assembled when all chunks 1 to N have arrived. Otherwise assembly starts 10 minutes after the last chunk: one wake-up per recording checks the time of the last chunk and plans itself again if it is too early. R2 needs equal parts of at least 5 MiB, so the job cuts the stream again. It works in slices and continues from the saved part. If the final object already exists, checked with `HEAD`, the job only saves the result.
6. **Gaps.** Chunks are slices of one file, so only the continuous beginning up to the first gap is assembled, and the recording is marked incomplete. If chunk 1 is missing, the segment fails. The chunks of an incomplete segment are kept for 24 hours: if the missing ones arrive, the segment is assembled again. After that they are deleted, late uploads are refused and the browser clears its copy. The chunks of a complete segment are deleted at once.
7. **Playback.** Segments play one after another. WebM from `MediaRecorder` has no duration, so the player takes it from the database.

States: `recording`, `assembling`, `ready`, `failed`, and a separate `is_incomplete` flag. "Interrupted" is not a state. The unique index "one active per lesson" covers only `recording`, so a new recording can start while the previous one is being assembled. If at least one segment is assembled, the recording is `ready`.

Rights: only the tutor of the lesson as `actor` starts a recording and uploads chunks, because the browser of whoever starts it does the recording. An admin can stop it and does everything else a tutor can.

A prototype was checked on 2026-12-24 in Chromium with 4 remote videos over plain WebRTC and the tab hidden: MP4 and WebM were recorded in full, and the file joined from chunks plays and seeks. Not checked: LiveKit's own track pausing, Safari, Firefox, an hour-long recording and the load on a weak computer. V01 checks the long recording.
