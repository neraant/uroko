# Deferred

Anton agreed on 2026-12-25 to leave these 21 tasks out of the first version. They are not cancelled: `SPEC.md` still has their criteria, and the task files keep their notes with the status `deferred`.

| Task                | What is left out                                                                                | Criteria left open                          | Criteria done in part |
| ------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------- |
| [C06](tasks/C06.md) | Recording: start, stop, uploads and the indicator. The capture code itself lands with PR 34     | 2.4.1, 2.4.2, 2.4.3, 2.4.4                  | none                  |
| [C09](tasks/C09.md) | Recording: assembly and failures                                                                | 2.4.9, 2.4.5                                | none                  |
| [C07](tasks/C07.md) | Recording: access and 90-day retention                                                          | 2.4.5, 2.4.6, 2.4.7, 2.4.8                  | 4.7.1.T11, 4.2.4.4    |
| [G02](tasks/G02.md) | Busy time from Google                                                                           | 3.6.6                                       | none                  |
| [G03](tasks/G03.md) | Automatic Meet meetings. A Meet link is pasted by hand (C08)                                    | 2.5.2, 2.5.3                                | none                  |
| [X01](tasks/X01.md) | Admin sign-in with a second factor and the workspace switcher                                   | 4.9.1.1, 4.9.1.2, 4.9.1.3, 4.9.1.4, 4.9.1.5 | R.3                   |
| [X02](tasks/X02.md) | User management and blocking                                                                    | 4.9.2.1, 4.9.2.2, 4.9.2.3, 4.9.2.4          | none                  |
| [X03](tasks/X03.md) | Service overview and the log screen. The log is already written                                 | 4.9.3.1                                     | 4.9.3.2               |
| [X04](tasks/X04.md) | User deletion by an admin                                                                       | 4.9.2.5                                     | none                  |
| [B06](tasks/B06.md) | Board export to PNG and PDF                                                                     | 1.3.4                                       | none                  |
| [B07](tasks/B07.md) | Board in homework                                                                               | none                                        | 4.4.1.1, 1.3.3        |
| [M03](tasks/M03.md) | Lesson packages                                                                                 | 4.5.2.6                                     | none                  |
| [M05](tasks/M05.md) | Applying a new price to future lessons. The price of a lesson is still fixed when it is created | none                                        | 4.5.1.2               |
| [H03](tasks/H03.md) | Replies, edits, pins and search in chat                                                         | 4.3.2.2, 4.3.2.5, 4.3.2.6, 4.3.3.4          | none                  |
| [W04](tasks/W04.md) | Annotations on submitted work                                                                   | 4.4.3.5                                     | none                  |
| [L05](tasks/L05.md) | Move requests from a student. The tutor moves lessons                                           | 3.4.5, 3.4.6                                | 4.7.1.T3, 4.7.1.T4    |
| [A05](tasks/A05.md) | Profile photo                                                                                   | none                                        | 4.1.3.1               |
| [P05](tasks/P05.md) | Student files tab                                                                               | none                                        | 4.2.2.3               |
| [U01](tasks/U01.md) | Animations for pleasant moments                                                                 | S.4                                         | S.6                   |
| [Z02](tasks/Z02.md) | Sign-up funnel                                                                                  | 4.10.10                                     | G.7                   |
| [Z03](tasks/Z03.md) | Product screens on the landing page                                                             | 4.10.2                                      | none                  |

Also incomplete until these tasks are done:

- 4.6.1.2: the tutor dashboard has no move requests (L05).
- 4.8.5: used space already counts recordings, but there are none (C06, C09).
- 2.1.5: no admin joins a call (X01).

**Do not create an admin account in production before X01.** The admin role works on the server, but its second factor does not exist yet. Sign-up cannot create an admin.

## Independent review

There is none since 2026-12-25, Anton confirmed it on 2026-12-30: e2e and unit tests replace it. Merged without `correctness-review` and `security-review`, or with no record of them: #38, #41 to #50 and everything after. In #28, #29 and #31 only the last changes were not reviewed. If a review is wanted later, start with access rights: files, invitations, chats, calls and payments.

## Removed from the interface

Empty screens and promises of deferred features are gone. The server, the database and the recorder in `apps/web/src/module/recording/capture` stayed. Each task brings its part back, the old code is in the git history of `apps/web` (search for the names below).

| Task          | What to bring back                                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| C06, C09, C07 | `RecordingsSection` on the lesson page, only for a lesson in Uroko. On the landing page: the call card, the "Also on board" list and the FAQ |
| X01, X02, X03 | `/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/log` behind `requireRole`, their menu items, and `/` leading an admin to `/admin`     |
| P05           | `/students/[id]/files` and the "Files" tab in `StudentNav`                                                                                   |
| M03           | Packages in the payments card on the landing page                                                                                            |
| W04           | Notes on the work in the homework card on the landing page                                                                                   |

The privacy policy and the terms still describe recordings, administrator access, busy time and Meet links from Google: a lawyer checks these texts before launch.

## Taking a task back

1. Set its status to `todo` and remove its row here.
2. Add its criteria to a check: a new `V` task or V01 and V02 if they are not done.
3. Bring back its screens and texts, see the table above.
4. Restore what waited for it: D01 shows move requests (L05), A04 also deletes photos, homework boards, recordings and packages (A05, B07, C07, M03).

A note in another task that mentions a deferred task can be skipped until then.
