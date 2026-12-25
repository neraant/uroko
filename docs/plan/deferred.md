# Deferred

Anton agreed on 2026-12-25 to leave these 22 tasks out of the first version. They are not cancelled: `SPEC.md` still has their criteria, and the task files keep their notes with the status `deferred`.

| Task                | What is left out                                                                                                                                                                                        | Criteria left open                          | Criteria done in part |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------- |
| [C06](tasks/C06.md) | Recording: start, stop, uploads and the indicator. The capture code itself lands with PR 34                                                                                                             | 2.4.1, 2.4.2, 2.4.3, 2.4.4                  | none                  |
| [C09](tasks/C09.md) | Recording: assembly and failures                                                                                                                                                                        | 2.4.9, 2.4.5                                | none                  |
| [C07](tasks/C07.md) | Recording: access and 90-day retention                                                                                                                                                                  | 2.4.5, 2.4.6, 2.4.7, 2.4.8                  | 4.7.1.T11, 4.2.4.4    |
| [G01](tasks/G01.md) | Google Calendar sync. Nearly finished on the branch [feat/g01-google-calendar](https://github.com/neraant/uroko/tree/feat/g01-google-calendar): keep it, its `docs/plan/tasks/G01.md` says what is left | 3.6.1, 3.6.2, 3.6.3, 3.6.4, 3.6.5           | none                  |
| [G02](tasks/G02.md) | Busy time from Google                                                                                                                                                                                   | 3.6.6                                       | none                  |
| [G03](tasks/G03.md) | Automatic Meet meetings. A Meet link is pasted by hand (C08)                                                                                                                                            | 2.5.2, 2.5.3                                | none                  |
| [X01](tasks/X01.md) | Admin sign-in with a second factor and the workspace switcher                                                                                                                                           | 4.9.1.1, 4.9.1.2, 4.9.1.3, 4.9.1.4, 4.9.1.5 | R.3                   |
| [X02](tasks/X02.md) | User management and blocking                                                                                                                                                                            | 4.9.2.1, 4.9.2.2, 4.9.2.3, 4.9.2.4          | none                  |
| [X03](tasks/X03.md) | Service overview and the log screen. The log is already written                                                                                                                                         | 4.9.3.1                                     | 4.9.3.2               |
| [X04](tasks/X04.md) | User deletion by an admin                                                                                                                                                                               | 4.9.2.5                                     | none                  |
| [B06](tasks/B06.md) | Board export to PNG and PDF                                                                                                                                                                             | 1.3.4                                       | none                  |
| [B07](tasks/B07.md) | Board in homework                                                                                                                                                                                       | none                                        | 4.4.1.1, 1.3.3        |
| [M03](tasks/M03.md) | Lesson packages                                                                                                                                                                                         | 4.5.2.6                                     | none                  |
| [M05](tasks/M05.md) | Applying a new price to future lessons. The price of a lesson is still fixed when it is created                                                                                                         | none                                        | 4.5.1.2               |
| [H03](tasks/H03.md) | Replies, edits, pins and search in chat                                                                                                                                                                 | 4.3.2.2, 4.3.2.5, 4.3.2.6, 4.3.3.4          | none                  |
| [W04](tasks/W04.md) | Annotations on submitted work                                                                                                                                                                           | 4.4.3.5                                     | none                  |
| [L05](tasks/L05.md) | Move requests from a student. The tutor moves lessons                                                                                                                                                   | 3.4.5, 3.4.6                                | 4.7.1.T3, 4.7.1.T4    |
| [A05](tasks/A05.md) | Profile photo                                                                                                                                                                                           | none                                        | 4.1.3.1               |
| [P05](tasks/P05.md) | Student files tab                                                                                                                                                                                       | none                                        | 4.2.2.3               |
| [U01](tasks/U01.md) | Animations for pleasant moments                                                                                                                                                                         | S.4                                         | S.6                   |
| [Z02](tasks/Z02.md) | Sign-up funnel                                                                                                                                                                                          | 4.10.10                                     | G.7                   |
| [Z03](tasks/Z03.md) | Product screens on the landing page                                                                                                                                                                     | 4.10.2                                      | none                  |

Also incomplete until these tasks are done:

- 4.6.1.2: the tutor dashboard has no move requests (L05).
- 4.8.5: used space already counts recordings, but there are none (C06, C09).
- 2.1.5: no admin joins a call (X01).

**Do not create an admin account in production before X01.** The admin role works on the server, but its second factor does not exist yet. Sign-up cannot create an admin.

## Independent review

Suspended on 2026-12-25. PRs merged since then had tests and green CI, but no `correctness-review` or `security-review` by a separate agent. To catch up, review every PR that has "No independent review" under Risks. Start with access rights: files, invitations, chats, calls and payments.

## Taking a task back

1. Set its status to `todo` and remove its row here.
2. Add its criteria to a check: a new `V` task or V01 and V02 if they are not done.
3. Restore what waited for it: D01 shows move requests (L05), A04 also deletes photos, homework boards, recordings, packages and the Google connection (A05, B07, C07, M03, G01).

A note in another task that mentions a deferred task can be skipped until then.
