# Spec

Requirements for Uroko, taken from the acceptance document [Uroko: detailed acceptance criteria](https://claude.ai/artifact/W7T6gtCU3cJuvABqD1HGsq), version of 2026-12-24. If the two differ, the document wins and this file must be updated.

How ambiguities and open questions were settled is in [docs/plan/decisions.md](docs/plan/decisions.md). Who builds what is in [docs/plan/README.md](docs/plan/README.md).

## Goal

Uroko gives a tutor one place for students, scheduling, online lessons, homework and payment tracking.

## Acceptance criteria

A criterion number is the feature number plus the item: "3.2, item 4" in the document is `3.2.4` here. Table rows have a `T` in the number, roles use `R`, style `S`, general requirements `G`. Do not change the numbers: the plan, tests and PRs refer to them.

### Roles

- **R.1** Tutor. Manages their own students, groups, lessons, whiteboards, homework and payments.
- **R.2** Student. Sees their own lessons, assignments, payments and chats, plus the lessons, chat and materials of their groups.
- **R.3** Admin. Sees and changes everything: users, lessons, whiteboards, chats, recordings, homework, payments and files.
- **R.4** A tutor does not see other tutors' data. A student in a group does not see other members' payments, submitted work or direct chats.

### 1. Whiteboard

The whiteboard is for working together in a lesson and for preparing materials in advance.

#### 1.1 Drawing together

- **1.1.1** All participants draw at the same time and see each other's changes in less than a second.
- **1.1.2** The whiteboard has a pen, shapes, arrows, text, sticky notes, an eraser and image insertion.
- **1.1.3** Participants' cursors are visible with their names.
- **1.1.4** Undo affects only the user's own changes.
- **1.1.5** The tutor can turn off drawing for everyone or for individual students.
- **1.1.6** If the connection drops, the user can keep drawing, and the changes are merged after reconnecting.

#### 1.2 Preparing outside a lesson

- **1.2.1** The tutor has a whiteboard library. A whiteboard can be created, renamed, copied and deleted without being tied to a lesson.
- **1.2.2** A prepared whiteboard can be attached to a lesson in advance or opened during a call.
- **1.2.3** The student does not see a prepared whiteboard until the tutor opens it.
- **1.2.4** Several whiteboards can be attached to one lesson.
- **1.2.5** A whiteboard can be saved as a template. The lesson gets a copy, and the template itself does not change.

#### 1.3 Saving and access after a lesson

- **1.3.1** Changes are saved automatically. After a page reload the whiteboard is as it was.
- **1.3.2** After the lesson, participants can open the whiteboard from the lesson card in view-only mode.
- **1.3.3** The tutor can allow drawing again, for example for homework.
- **1.3.4** A whiteboard can be downloaded as PNG or PDF.

### 2. Calls

The lesson takes place inside Uroko: video, whiteboard, chat and materials are open on one screen.

#### 2.1 Joining a lesson

- **2.1.1** A participant joins from the lesson card, from the dashboard or through the link in a reminder.
- **2.1.2** Joining opens 10 minutes before the start. The tutor can join earlier.
- **2.1.3** Before joining, the user can test the camera, microphone and speakers and choose devices.
- **2.1.4** If the browser has not granted access to the camera or microphone, Uroko explains how to turn it on. The user can also join without them.
- **2.1.5** Only the lesson's participants and an admin can join, and the admin's presence is visible to everyone. An outsider with the link is refused.
- **2.1.6** A student who arrives before the tutor waits on a waiting screen.

#### 2.2 Video call

- **2.2.1** The call works one to one and in a group of up to 10 people including the tutor.
- **2.2.2** A participant turns the camera and microphone on and off and shares a screen, window or tab.
- **2.2.3** The tutor can mute a student's microphone and remove a participant from the call.
- **2.2.4** On a weak network, video quality drops before audio is lost.
- **2.2.5** After a disconnect, the participant returns to the call automatically. The call is not interrupted for the others.
- **2.2.6** The tutor ends the lesson for everyone. If the tutor just leaves, the call closes after 10 minutes.
- **2.2.7** A student can raise a hand, and the tutor sees the queue.

#### 2.3 Lesson workspace

- **2.3.1** The whiteboard, chat, materials and lesson plan open next to the video.
- **2.3.2** A participant can enlarge the whiteboard or a material while the video stays visible.
- **2.3.3** Switching between panels does not interrupt the call.
- **2.3.4** On a phone, panels open one at a time over the video.

#### 2.4 Call recording

- **2.4.1** The tutor starts and stops the recording of a built-in call. Recording is off by default.
- **2.4.2** While recording is on, everyone sees a clear indicator. Someone joining later sees it before they join.
- **2.4.3** A participant who objects to being recorded can leave or turn off the camera and microphone.
- **2.4.4** The recording includes audio, participants' video and screen sharing.
- **2.4.5** The finished recording appears in the lesson card, and the tutor gets a notification.
- **2.4.6** The tutor decides whether to open the recording to participants. By default only the tutor and an admin can see it.
- **2.4.7** The tutor can watch, download and delete a recording, while a student can only watch one that has been opened to them.
- **2.4.8** A recording is kept for 90 days. The tutor gets a warning 7 days before it is deleted.
- **2.4.9** If a recording fails, the tutor sees an error in the lesson card.

#### 2.5 Google Meet

- **2.5.1** Instead of the built-in call, the tutor pastes a Meet link. The join button opens it.
- **2.5.2** With Google connected, the meeting is created automatically together with the lesson.
- **2.5.3** When a lesson is rescheduled the link is kept, and when it is cancelled an automatically created meeting is deleted.
- **2.5.4** The whiteboard and chat for such a lesson open in Uroko in a separate tab. Recording in Uroko is not available.

#### 2.6 Chat during a call

- **2.6.1** An individual lesson opens the direct chat with the student, and a group lesson opens the group chat. There is no separate call chat.
- **2.6.2** The whole history is available, including materials sent before the lesson.
- **2.6.3** A material opens next to the video, and the call is not interrupted.
- **2.6.4** When the chat panel is closed, a counter shows new messages.
- **2.6.5** Everything sent during the lesson stays in the chat afterwards.
- **2.6.6** The tutor can show a material to all participants or insert an image from the chat into the whiteboard.

### 3. Calendar and planning

Uroko has its own calendar, and it works fully without Google.

#### 3.1 Calendar

- **3.1.1** The tutor sees lessons in day, week, month and list views.
- **3.1.2** A lesson is created by clicking a free time and moved by dragging.
- **3.1.3** The calendar can be filtered by student and group. Cancelled lessons can be hidden.
- **3.1.4** The student has the same calendar in view-only mode.
- **3.1.5** The tutor can mark personal busy time. Students do not see it.

#### 3.2 Creating a lesson

- **3.2.1** The tutor chooses a student or group, date, time, duration, price and format.
- **3.2.2** There are three formats: a call in Uroko, Google Meet or an in-person meeting.
- **3.2.3** A topic, plan, files and a whiteboard can be added to a lesson.
- **3.2.4** If the lesson overlaps another lesson or busy time, a warning appears, but the lesson can still be saved.
- **3.2.5** The lesson appears for the student immediately if they have an account.

#### 3.3 Recurring lessons

- **3.3.1** A lesson repeats every week or every two weeks on chosen days: until a date, a set number of times or with no end.
- **3.3.2** When changing or cancelling, the tutor chooses: only this lesson, this and following lessons, or the whole series.
- **3.3.3** Completed lessons do not change when the series is edited.
- **3.3.4** When clocks change to or from daylight saving time, the lesson stays at the same hour in the tutor's time zone.

#### 3.4 Rescheduling and cancelling

- **3.4.1** The tutor reschedules or cancels a lesson and can give a reason.
- **3.4.2** Participants get a notification with the old and new time.
- **3.4.3** A cancelled lesson stays in the history and is not charged by default.
- **3.4.4** For a late cancellation, the tutor can still charge for the lesson.
- **3.4.5** A student can ask to reschedule and suggest a time. The lesson moves only after the tutor agrees.
- **3.4.6** In a group lesson, one student's request changes nothing for the others until the tutor accepts it.

#### 3.5 Statuses and attendance

- **3.5.T1** Scheduled. When it applies: the lesson is created. What happens to payment: no charge.
- **3.5.T2** Completed. When it applies: the lesson time has ended. What happens to payment: each participant is charged.
- **3.5.T3** Cancelled. When it applies: the tutor cancelled the lesson. What happens to payment: no charge unless the tutor specified otherwise.

- **3.5.1** The "Completed" status is set automatically, and the tutor can correct it.
- **3.5.2** The tutor marks for each student whether they attended the lesson. The default is "attended".
- **3.5.3** For a student who missed the lesson, the tutor decides whether to keep or remove the charge.
- **3.5.4** After the lesson, the tutor can write a summary that participants will see.

#### 3.6 Google Calendar

- **3.6.1** The tutor connects and disconnects their Google Calendar in settings and chooses the calendar for lessons.
- **3.6.2** Creating, rescheduling and cancelling a lesson in Uroko shows up in Google within a minute.
- **3.6.3** Uroko remains the source of truth: edits made in Google do not change the lesson.
- **3.6.4** If access to Google is lost, the schedule works as before, and the tutor sees a request to reconnect.
- **3.6.5** After reconnecting, missed changes come through without duplicates.
- **3.6.6** Busy time from Google is visible in the Uroko calendar and counts in overlap warnings.

### 4. Everything else

This covers accounts, students and groups, chats, homework, payments, dashboards, notifications, files, the admin panel and the landing page.

#### 4.1 Accounts and access

A tutor signs up on their own, and a student gets into Uroko only by invitation.

##### 4.1.1 Sign-up and sign-in

- **4.1.1.1** A tutor signs up with email and password or through Google.
- **4.1.1.2** With email sign-up, the account starts working after the address is confirmed through a link in an email.
- **4.1.1.3** A forgotten password can be reset through a link. The link is valid for 1 hour and works once.
- **4.1.1.4** When sign-in fails, the message does not reveal whether that email exists.
- **4.1.1.5** A user can sign out on the current device or on all devices at once.

##### 4.1.2 Inviting a student

- **4.1.2.1** The tutor sends an email invitation from the student card or copies a link.
- **4.1.2.2** The link is valid for 7 days and tied to one card. The tutor can revoke it or send it again.
- **4.1.2.3** After accepting, the student immediately sees the lessons, assignments and payments the tutor entered earlier.
- **4.1.2.4** The card shows the state: not invited, invited, connected.
- **4.1.2.5** If the student already has an account, the invitation adds one more tutor to it. Data from different tutors is not mixed.

##### 4.1.3 Profile and settings

- **4.1.3.1** A user changes their name, photo, interface language and time zone.
- **4.1.3.2** The time zone is detected from the browser at first sign-in, and all times in the interface are shown in it.
- **4.1.3.3** The tutor sets the currency, default lesson duration and default price. They are filled in for new lessons.
- **4.1.3.4** A user can request deletion of their account. Before deletion they see which data will be lost.

##### 4.1.4 Access rights

- **4.1.4.1** Every page, file and recording checks access rights on the server. A direct link to someone else's data does not open it.
- **4.1.4.2** After a student is disconnected from a tutor, access is lost immediately, including links to files.

#### 4.2 Students and groups

All information about a student is gathered in one card, and several students can be combined into a group.

##### 4.2.1 Student list

- **4.2.1.1** The tutor sees each student's name, subject, next lesson and debt.
- **4.2.1.2** The list can be searched by name and filtered by group, subject, whether there is a debt, and status.
- **4.2.1.3** An empty list suggests adding the first student.

##### 4.2.2 Student card

- **4.2.2.1** A name is enough to create a card. Email, phone, subject, level, learning goal and lesson price are optional.
- **4.2.2.2** A student can be managed without an account: lessons, homework and payments work before the invitation too.
- **4.2.2.3** The card has tabs for lessons, homework, payments, files and notes.
- **4.2.2.4** The student does not see the tutor's notes, and the interface says so directly.
- **4.2.2.5** The contact of a parent or payer is stored in the card separately from the student's contacts.

##### 4.2.3 Archive

- **4.2.3.1** An archived student disappears from active lists, but their history and debt are kept.
- **4.2.3.2** If the student has upcoming lessons, Uroko suggests cancelling them before archiving.
- **4.2.3.3** A student can be restored from the archive with their whole history.
- **4.2.3.4** An archived student keeps read-only access to past materials.

##### 4.2.4 Groups

- **4.2.4.1** The tutor creates a group with a name, subject and members. A student can belong to several groups.
- **4.2.4.2** A group has a lesson price per student. It can be changed for an individual member.
- **4.2.4.3** A new member is added to all the group's upcoming lessons and to its chat.
- **4.2.4.4** A removed member disappears from upcoming lessons and loses access to the group's chat and materials. Their homework and payments are kept.
- **4.2.4.5** Changing the members does not change attendance and charges for past lessons.

#### 4.3 Chats

Messages and materials are kept in one chat that is available both outside a lesson and during a call.

##### 4.3.1 Direct and group chats

- **4.3.1.1** A direct chat appears when a student has connected to the tutor. A group chat is created together with the group.
- **4.3.1.2** The tutor and all group members write in the group chat. There are no direct chats between students.
- **4.3.1.3** A new member sees the whole history of the group chat.
- **4.3.1.4** The chat list is sorted by latest message, and each chat shows the number of unread messages.

##### 4.3.2 Messages

- **4.3.2.1** A message appears for the other person without a page refresh.
- **4.3.2.2** A user can reply to a specific message and edit or delete their own. Edited and deleted messages are marked.
- **4.3.2.3** A direct chat shows whether a message has been read.
- **4.3.2.4** If the connection drops, an unsent message is not lost and can be sent again.
- **4.3.2.5** The tutor can delete any message in a group chat.
- **4.3.2.6** A chat can be searched by text and file names.

##### 4.3.3 Files and materials

- **4.3.3.1** Images, PDFs, documents, audio and other files of up to 50 MB each can be sent in a chat.
- **4.3.3.2** Images, PDFs and audio open inside Uroko, and other files are downloaded.
- **4.3.3.3** The "Materials" tab collects all files and links from the chat.
- **4.3.3.4** The tutor can pin important messages and materials.

#### 4.4 Homework

An assignment goes all the way through Uroko: the tutor assigns it, the student submits it, the tutor reviews it.

##### 4.4.1 Assigning homework

- **4.4.1.1** The tutor sets a title, description and due date and attaches files, links or a whiteboard.
- **4.4.1.2** An assignment can be given to a student, a group or part of a group and linked to a lesson.
- **4.4.1.3** The student does not see a draft. Once it is assigned, they get a notification.
- **4.4.1.4** If the tutor changes an assignment that has already been given, the student sees a note about it.
- **4.4.1.5** An assignment can be saved to a library and given again to others.

##### 4.4.2 Submitting

- **4.4.2.1** The student submits text, files or both. A photo can be taken directly from a phone.
- **4.4.2.2** A draft answer is saved automatically.
- **4.4.2.3** Until the review starts, the student can withdraw the work and correct it.
- **4.4.2.4** Work can be submitted after the due date, and it is marked as submitted late.
- **4.4.2.5** Students in a group do not see each other's work.
- **4.4.2.6** For a student without an account, the tutor can mark the work as submitted.

##### 4.4.3 Reviewing

- **4.4.3.T1** Assigned. What it means: the work has not been submitted yet. Whose next step: student.
- **4.4.3.T2** Submitted. What it means: the work is waiting for review. Whose next step: tutor.
- **4.4.3.T3** Needs changes. What it means: the tutor returned the work with a comment. Whose next step: student.
- **4.4.3.T4** Accepted. What it means: the review is finished. Whose next step: no one.

- **4.4.3.1** The tutor sees a queue of all work to review, oldest first.
- **4.4.3.2** The tutor writes a comment, attaches files and can give a grade in free form.
- **4.4.3.3** When work is returned for changes, all previous versions and comments are kept.
- **4.4.3.4** A group assignment shows who has submitted, who has not and who was late.
- **4.4.3.5** The tutor can annotate on top of an image or PDF.

#### 4.5 Payments

Uroko calculates how much a student owes and how much they have paid. The money itself does not pass through Uroko.

##### 4.5.1 Charges

- **4.5.1.1** When a lesson is completed, each participant is charged their lesson price.
- **4.5.1.2** The price is fixed in the lesson. When the price changes, Uroko asks whether to apply it to upcoming lessons. Completed lessons do not change.
- **4.5.1.3** The tutor can add a manual charge, for example for a textbook, and give a discount.
- **4.5.1.4** Correcting a lesson's status or attendance recalculates the charge immediately.

##### 4.5.2 Payments and balance

- **4.5.2.1** The tutor records the amount, date, payment method and a comment.
- **4.5.2.2** The balance equals total payments minus total charges. A negative balance is shown as a debt, a positive one as a prepayment.
- **4.5.2.3** A payment covers the oldest charges first, so each lesson shows whether it is paid.
- **4.5.2.4** A payment can be corrected or deleted, and the change history is kept.
- **4.5.2.5** Each student has one currency. Amounts in different currencies are not added together.
- **4.5.2.6** The tutor can sell a package of several lessons. Completed lessons are deducted from it, and both see what is left.

##### 4.5.3 Overview and history

- **4.5.3.1** The tutor sees debts by student and the amounts received and charged for a chosen period.
- **4.5.3.2** The student sees only their own charges, payments and balance and cannot change them.
- **4.5.3.3** The tutor can send a debt reminder with one button.
- **4.5.3.4** The payment history for a period can be exported to CSV.

#### 4.6 Dashboards

After signing in, everyone sees what needs their attention today.

##### 4.6.1 Tutor dashboard

- **4.6.1.1** It shows lessons for today and the next 7 days. The nearest one has a join button.
- **4.6.1.2** It shows work to review, students with a debt, unread messages and rescheduling requests.
- **4.6.1.3** Each item leads straight to the relevant lesson, work or student.
- **4.6.1.4** A new tutor sees a short list of first steps: add a student, create a lesson, send an invitation.

##### 4.6.2 Student dashboard

- **4.6.2.1** It shows the next lesson with a join button, unfinished assignments by due date, the balance and unread messages.
- **4.6.2.2** Overdue assignments and work that needs changes are highlighted.
- **4.6.2.3** If there are several tutors, each item shows which one it belongs to.

#### 4.7 Notifications

Important events arrive by email and in a notification center inside Uroko (new).

##### 4.7.1 Events

- **4.7.1.T1** Lesson coming up. To whom: all participants. When: 24 hours and 1 hour before.
- **4.7.1.T2** Lesson created, rescheduled or cancelled. To whom: students. When: immediately.
- **4.7.1.T3** Rescheduling request. To whom: tutor. When: immediately.
- **4.7.1.T4** Answer to a rescheduling request. To whom: student. When: immediately.
- **4.7.1.T5** New assignment. To whom: student. When: immediately.
- **4.7.1.T6** Assignment due soon. To whom: student, if the work is not submitted. When: 24 hours before.
- **4.7.1.T7** Work submitted. To whom: tutor. When: immediately.
- **4.7.1.T8** Work reviewed or returned. To whom: student. When: immediately.
- **4.7.1.T9** Debt. To whom: student. When: when the tutor sends a reminder.
- **4.7.1.T10** Unread messages. To whom: recipient. When: after 30 minutes, in one email.
- **4.7.1.T11** Recording is ready, failed or will soon be deleted. To whom: tutor. When: immediately or 7 days before.

##### 4.7.2 Delivery rules

- **4.7.2.1** A user turns email on and off for each type of event. Emails about sign-in and security cannot be turned off.
- **4.7.2.2** An email arrives in the recipient's language, with times in their time zone.
- **4.7.2.3** After a lesson is rescheduled or cancelled, the old reminders are not sent.
- **4.7.2.4** One event does not arrive twice, and creating a series of lessons sends one email.
- **4.7.2.5** An email links straight to the relevant screen.
- **4.7.2.6** A student without an account does not get emails about lessons.

#### 4.8 Files

One storage serves chats, homework, lessons, whiteboards and recordings.

- **4.8.1** Progress is visible during an upload. A failed upload can be retried.
- **4.8.2** A file that is too large or not supported is rejected with a clear explanation.
- **4.8.3** A file is available to the same people as the message, assignment or lesson it belongs to.
- **4.8.4** A download link is temporary and does not work for outsiders.
- **4.8.5** The tutor sees how much space their files and recordings take up.

#### 4.9 Admin panel

An admin manages the whole service from a separate section and has access to all users' data.

##### 4.9.1 Admin access

- **4.9.1.1** The admin role cannot be obtained through sign-up. The first admin is assigned when the service is launched, and the others are assigned by an existing admin.
- **4.9.1.2** An admin opens and changes the data of any tutor and student, including chats, recordings and payments.
- **4.9.1.3** Tutors and students do not see the admin section and cannot open it through a direct link.
- **4.9.1.4** The last admin cannot be deleted or lose the role.
- **4.9.1.5** Admin sign-in requires a second factor.

##### 4.9.2 Managing users

- **4.9.2.1** An admin searches users by name and email and filters them by role and status.
- **4.9.2.2** A user's card shows their role, sign-up date, last sign-in and connected students or tutors.
- **4.9.2.3** An admin can block and unblock a user. A blocked user loses access immediately, and their data is kept.
- **4.9.2.4** An admin can send a password reset link but does not see the password itself.
- **4.9.2.5** Before a user is deleted, the admin sees which data will be lost and has to confirm.

##### 4.9.3 Service overview and log

- **4.9.3.1** An admin sees the number of active tutors and students, completed lessons and storage used.
- **4.9.3.2** A log records which admin opened or changed what in other people's data, and when. Log entries cannot be changed from the interface.

#### 4.10 Landing page

A public page explains to a tutor within a minute why they need Uroko and leads them to sign up.

- **4.10.1** The first screen says who Uroko is for and what it gives them, and shows a "Get started" button.
- **4.10.2** Below it, the whiteboard, calls, calendar, homework and payment tracking are shown with real product screens.
- **4.10.3** There is a section on how to start, answers to common questions and a second sign-up button at the bottom.
- **4.10.4** The "Sign in" button is always visible. For a signed-in user it leads to their dashboard.
- **4.10.5** The page is available in English and Russian, and each language has its own address.
- **4.10.6** The page works well on a phone and meets the general speed requirement.
- **4.10.7** The page has a title, description and image for search engines and social networks.
- **4.10.8** The bottom of the page links to the privacy policy, terms and contacts.
- **4.10.9** Only real testimonials and figures appear.
- **4.10.10** Analytics shows how many visitors clicked "Get started" and completed sign-up.

### Character and style

Uroko looks playful and never boring, but does not get in the way of teaching a lesson.

- **S.1** The product has a bright palette, expressive headings and its own illustrations. The landing page and the app look like one whole.
- **S.2** The copy is lively and friendly, and in Russian it uses the same form of address ("ty" or "vy") across the whole product.
- **S.3** Empty screens cheer the user up with a joke or an illustration and suggest the next step.
- **S.4** Pleasant moments are marked with a short animation: the first lesson, accepted homework, assignments finished on time.
- **S.5** In calls, on the whiteboard, in payments and in error messages the design is calmer, and the copy is direct and free of jokes.
- **S.6** Animations do not delay actions and are turned off if reduced motion is selected in the system.
- **S.7** Bright colors keep readable text contrast of at least 4.5:1.

### General requirements

- **G.1** Languages: the whole interface, emails and error messages are available in English and Russian. The language changes without signing in again.
- **G.2** Formats: dates, numbers and currencies are shown by the rules of the chosen language.
- **G.3** Devices: everything works in the two latest versions of Chrome, Safari, Edge and Firefox. The site works well on a phone, while screen sharing is available only on a computer.
- **G.4** Speed: the main screens open in no more than 2.5 seconds on ordinary mobile internet.
- **G.5** Errors: when something fails, the user sees what happened and what to do. Entered data is not lost.
- **G.6** Accessibility: the main scenarios, except drawing on the whiteboard, can be completed with a keyboard.
- **G.7** Privacy: message texts, notes, files and recordings do not get into analytics.

## Out of scope

- Accepting payments online.
- Schools with several tutors and their own administrators. The admin role in Uroko applies to the whole service.
- A mobile app for iOS and Android.
- Recording lessons held in Google Meet.
- Tutor search and public profiles.
- A separate parent account.

## Open questions

None. All the document's questions are settled in [docs/plan/decisions.md](docs/plan/decisions.md).
