import { randomUUID } from "node:crypto";
import { type Browser, expect, type Locator, type Page, test, type WebSocketRoute } from "@playwright/test";
import { createDatabase } from "@workspace/database/client";
import { accountTable, userTable } from "@workspace/database/schema/auth.schema";
import { callSessionTable } from "@workspace/database/schema/call.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { outboxTable } from "@workspace/database/schema/outbox.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { getTestDatabaseUrl } from "@workspace/database/testing";
import { hashPassword } from "better-auth/crypto";
import { changeLanguage, createUser, PASSWORD, signIn, signUp, withDatabase } from "./helpers";
import { PDF_FILE, TEXT_FILE } from "./sample-files";

const MINUTE_MS = 60_000;
const LIVEKIT_TOKEN_REVOCATION_MS = 2_000;

test.use({
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
});

type LessonOptionsType = { startsInMinutes?: number; classmate?: { id: string; name: string } };

async function createLesson({ startsInMinutes = 5, classmate }: LessonOptionsType = {}) {
  const { db, close } = createDatabase(getTestDatabaseUrl("app_e2e"));
  const password = await hashPassword(PASSWORD);

  async function createUser(role: "tutor" | "student", name: string) {
    const id = randomUUID();
    const email = `${role}-${id}@example.com`;
    await db.insert(userTable).values({ id, name, email, role, emailVerified: true });
    await db.insert(accountTable).values({ id, accountId: id, providerId: "credential", userId: id, password });
    return { id, email };
  }

  try {
    const tutor = await createUser("tutor", "Anna Petrova");
    const student = await createUser("student", "Mia Novak");
    const [studentId, lessonId] = [randomUUID(), randomUUID()];
    const startsAt = new Date(Date.now() + startsInMinutes * MINUTE_MS);
    await db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.id, userId: student.id, name: "Mia Novak", currency: "EUR" });
    const groupId = classmate ? randomUUID() : null;
    const classmateId = randomUUID();
    if (classmate && groupId) {
      await db.insert(studentTable).values({
        id: classmateId,
        tutorId: tutor.id,
        userId: classmate.id,
        name: classmate.name,
        currency: "EUR",
      });
      await db
        .insert(groupTable)
        .values({ id: groupId, tutorId: tutor.id, name: "English A2", lessonPrice: 0, currency: "EUR" });
      await db.insert(groupMemberTable).values([
        { groupId, studentId },
        { groupId, studentId: classmateId },
      ]);
    }
    await db.insert(lessonTable).values({
      id: lessonId,
      tutorId: tutor.id,
      studentId: groupId ? null : studentId,
      groupId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 60 * MINUTE_MS),
      format: "uroko",
      topic: "Present perfect",
    });
    const participantIds = classmate ? [studentId, classmateId] : [studentId];
    await db
      .insert(lessonParticipantTable)
      .values(participantIds.map((id) => ({ lessonId, studentId: id, price: 0, currency: "EUR" as const })));
    return { tutor, student, studentCardId: studentId, lessonId, lessonUrl: `/lessons/${lessonId}` };
  } finally {
    await close();
  }
}

async function openAs(page: Page, email: string, url: string): Promise<void> {
  await signIn(page, email);
  await expect(page).toHaveURL("/dashboard");
  await page.goto(url);
}

const listParticipants = (page: Page) => page.getByRole("region", { name: "In the call" }).getByRole("listitem");

const findParticipant = (page: Page, name: string) => listParticipants(page).filter({ hasText: name });

async function expectPlaying(media: Locator): Promise<void> {
  const readProgress = () =>
    media.evaluate((element: HTMLMediaElement) =>
      element instanceof HTMLVideoElement ? element.getVideoPlaybackQuality().totalVideoFrames : element.currentTime,
    );
  await expect(media).toBeAttached();
  const start = await readProgress();
  await expect.poll(readProgress, { timeout: 10_000 }).toBeGreaterThan(start);
}

async function enterCall(page: Page, email: string, lessonUrl: string): Promise<void> {
  await openAs(page, email, `${lessonUrl}/call`);
  await joinButton(page).click();
  await expect(page.getByRole("group", { name: "Call controls" })).toBeVisible();
}

async function startCall(browser: Browser, options?: LessonOptionsType) {
  const lesson = await createLesson(options);
  const tutorContext = await browser.newContext();
  const [tutorPage, studentPage] = await Promise.all([tutorContext.newPage(), browser.newPage()]);
  await enterCall(tutorPage, lesson.tutor.email, lesson.lessonUrl);
  await enterCall(studentPage, lesson.student.email, lesson.lessonUrl);
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeVisible();
  return { ...lesson, tutorContext, tutorPage, studentPage };
}

const joinButton = (page: Page) => page.getByRole("button", { name: "Join the call" });

test("a student waits for the tutor and enters the call when the tutor starts it", async ({ browser }, testInfo) => {
  const { tutor, student, lessonUrl } = await createLesson();
  const [studentPage, tutorPage, strangerPage] = await Promise.all([
    browser.newPage(),
    browser.newPage(),
    browser.newPage(),
  ]);

  await openAs(studentPage, student.email, lessonUrl);
  await studentPage.getByRole("link", { name: "Join the call" }).click();
  await joinButton(studentPage).click();
  await expect(studentPage.getByRole("heading", { name: "Waiting for the tutor" })).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("waiting.png"), fullPage: true });

  let isVideoDown = true;
  await tutorPage.routeWebSocket(/:7880/, (socket) => void (isVideoDown ? socket.close() : socket.connectToServer()));
  await openAs(tutorPage, tutor.email, lessonUrl);
  await expect(tutorPage.getByText("You can join now.")).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("lesson.png"), fullPage: true });
  await tutorPage.goto(`${lessonUrl}/call`);
  await joinButton(tutorPage).click();
  await expect(tutorPage.getByRole("alert").filter({ hasText: "Video calls don’t work right now" })).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("video-down.png"), fullPage: true });
  isVideoDown = false;
  await tutorPage.getByRole("button", { name: "Join again" }).click();

  for (const page of [tutorPage, studentPage]) {
    await expect(listParticipants(page)).toHaveCount(2, { timeout: 10_000 });
    await expect(findParticipant(page, "Anna Petrova")).toContainText("Tutor");
    await expect(findParticipant(page, "Mia Novak")).toBeVisible();
  }
  for (const [page, other] of [
    [tutorPage, "Mia Novak"],
    [studentPage, "Anna Petrova"],
  ] as const) {
    await expectPlaying(page.getByLabel(`Camera: ${other}`));
    await expectPlaying(findParticipant(page, other).locator("audio"));
  }
  await studentPage.screenshot({ path: testInfo.outputPath("in-call.png"), fullPage: true });

  await signUp(strangerPage);
  await strangerPage.goto(`${lessonUrl}/call`);
  await expect(strangerPage.getByRole("alert").filter({ hasText: "There is no such call" })).toBeVisible();
  await strangerPage.screenshot({ path: testInfo.outputPath("refused.png"), fullPage: true });

  await studentPage.getByRole("button", { name: "Leave the call" }).click();
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeHidden();
  await expect(joinButton(studentPage)).toBeVisible();
});

test("a participant tests and chooses devices before joining", async ({ page, context }, testInfo) => {
  await context.grantPermissions(["camera", "microphone"]);
  const { tutor, lessonUrl } = await createLesson();
  await openAs(page, tutor.email, `${lessonUrl}/call`);

  const preview = page.getByLabel("Your camera");
  await expect(preview).toBeVisible();
  await expect(preview).toHaveJSProperty("paused", false);
  await page.getByRole("button", { name: "Play a test sound" }).click();
  await expect(page.getByText("Didn’t hear anything?")).toBeVisible();
  await expect(page.getByText("We can hear you.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("devices.png"), fullPage: true });

  const microphone = page.getByRole("combobox", { name: "Microphone" });
  await microphone.click();
  await page.getByRole("option", { name: "Fake Audio Input 2" }).click();
  await expect(microphone).toContainText("Fake Audio Input 2");
  await expect(page.getByText("We can hear you.")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Turn off camera" }).click();
  await expect(preview).toBeHidden();
  await expect(page.getByRole("button", { name: "Turn on camera" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("camera-off.png"), fullPage: true });
});

test("blocked access is explained and does not stop from joining", async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
    const queryPermission = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = (descriptor) => {
      if (descriptor.name === "camera" || descriptor.name === "microphone") {
        return Promise.resolve({
          name: descriptor.name,
          state: "denied",
          onchange: null,
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent() {
            return false;
          },
        });
      }
      return queryPermission(descriptor);
    };
  });
  const { tutor, lessonUrl } = await createLesson();
  await openAs(page, tutor.email, `${lessonUrl}/call`);

  const hint = page
    .getByRole("status")
    .filter({ hasText: "The browser doesn’t let Uroko use the camera and microphone" });
  await expect(hint).toContainText("Click the icon to the left of the page address");
  await hint.getByRole("button", { name: "Try again" }).click();
  await expect(hint).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("blocked.png"), fullPage: true });

  await joinButton(page).click();
  await expect(findParticipant(page, "Anna Petrova")).toBeVisible();
});

test("a participant turns the camera and microphone off and shares the screen", async ({ browser }, testInfo) => {
  const { tutorPage, studentPage } = await startCall(browser);
  const mia = findParticipant(tutorPage, "Mia Novak");
  await expect(mia.getByLabel("Microphone is on")).toBeVisible();

  await studentPage.getByRole("button", { name: "Turn off camera" }).click();
  await studentPage.getByRole("button", { name: "Turn off microphone" }).click();
  await expect(mia.getByLabel("Camera: Mia Novak")).toBeHidden();
  await expect(mia.getByLabel("Microphone is off")).toBeVisible();

  await studentPage.getByRole("button", { name: "Turn on camera" }).click();
  await expectPlaying(mia.getByLabel("Camera: Mia Novak"));

  await tutorPage.getByRole("button", { name: "Share screen" }).click();
  await expectPlaying(studentPage.getByLabel("Screen: Anna Petrova"));
  await expect(tutorPage.getByText("Everyone in the call sees your screen")).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("screen.png"), fullPage: true });
  await studentPage.setViewportSize({ width: 390, height: 844 });
  await studentPage.screenshot({ path: testInfo.outputPath("screen-phone.png"), fullPage: true });

  await tutorPage.getByRole("button", { name: "Stop sharing" }).click();
  await expect(studentPage.getByLabel("Screen: Anna Petrova")).toBeHidden();
});

const markElement = (media: Locator) => media.evaluate((element) => void (element.dataset.marked = "yes"));

test("the board, materials, plan and chat open next to the video without interrupting it", async ({
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  const { tutor, student, lessonUrl } = await createLesson();
  const [tutorPage, studentPage] = await Promise.all([browser.newPage(), browser.newPage()]);
  await openAs(tutorPage, tutor.email, lessonUrl);
  const materials = tutorPage.getByRole("region", { name: "Materials", exact: true });
  await materials.getByRole("button", { name: "Edit materials" }).click();
  await materials.getByLabel("Plan").fill("1. Warm-up\n2. Irregular verbs");
  await materials.getByLabel("Choose files or drop them here").setInputFiles([PDF_FILE, TEXT_FILE]);
  await expect(materials.getByText("Uploaded")).toHaveCount(2);
  await materials.getByRole("button", { name: "Save" }).click();
  await expect(materials.getByRole("button", { name: "Edit materials" })).toBeVisible();
  await tutorPage.goto(`${lessonUrl}/call`);
  await joinButton(tutorPage).click();
  await enterCall(studentPage, student.email, lessonUrl);

  const video = tutorPage.getByLabel("Camera: Mia Novak");
  const tutorVideo = studentPage.getByLabel("Camera: Anna Petrova");
  for (const media of [video, tutorVideo]) {
    await expectPlaying(media);
    await markElement(media);
  }

  const toggle = (name: string) => tutorPage.getByRole("button", { name, exact: true });
  const panel = (name: string) => tutorPage.getByRole("region", { name, exact: true });
  await toggle("Plan").click();
  await expect(panel("Plan").getByText("2. Irregular verbs")).toBeVisible();
  await toggle("Chat").click();
  await toggle("Whiteboards").click();
  await toggle("Materials").click();
  for (const name of ["Plan", "Chat", "Whiteboards", "Materials"]) {
    await expect(panel(name)).toBeInViewport();
    await expect(toggle(name)).toHaveAttribute("aria-pressed", "true");
  }
  await expect(video).toBeInViewport();
  await tutorPage.screenshot({ path: testInfo.outputPath("all-panels.png") });

  await toggle("Plan").click();
  await toggle("Chat").click();
  await expect(panel("Plan")).toBeHidden();
  await toggle("Enlarge: Whiteboards").click();
  await expect(video).toBeInViewport({ ratio: 0.99 });
  await tutorPage.screenshot({ path: testInfo.outputPath("board-enlarged.png") });

  await expect(panel("Materials").getByRole("link", { name: "Vocabulary.txt" })).toBeVisible();
  await panel("Materials").getByRole("button", { name: "Exercises.pdf" }).press("Enter");
  await expect(panel("Materials").getByText("Unit 1. Present Perfect")).toBeVisible();
  const smallWidth = (await panel("Materials").boundingBox())?.width ?? 0;
  await toggle("Enlarge: Materials").click();
  await expect(toggle("Enlarge: Whiteboards")).toBeVisible();
  expect((await panel("Materials").boundingBox())?.width).toBeGreaterThan(smallWidth * 1.5);
  await expect(video).toBeInViewport({ ratio: 0.99 });
  await expect(toggle("Leave the call")).toBeInViewport();
  await tutorPage.screenshot({ path: testInfo.outputPath("material-enlarged.png") });

  const lastPage = panel("Materials").getByRole("group", { name: "Page 12" });
  await lastPage.scrollIntoViewIfNeeded();
  await expect(lastPage.getByText("Unit 12. Practice")).toBeVisible();
  await toggle("Materials").click();
  await expect(panel("Materials")).toBeHidden();
  await toggle("Materials").click();
  await expect(lastPage).toBeInViewport();
  await expect(lastPage.getByText("Unit 12. Practice")).toBeVisible();
  await toggle("Back to the files").click();
  await expect(panel("Materials").getByRole("button", { name: "Exercises.pdf" })).toBeFocused();

  for (const media of [video, tutorVideo]) {
    await expect(media).toHaveAttribute("data-marked", "yes");
    await expectPlaying(media);
  }
});

test("on a phone the panels open one at a time over the video", async ({ page }, testInfo) => {
  const { tutor, lessonUrl } = await createLesson();
  await signIn(page, tutor.email);
  await expect(page).toHaveURL("/dashboard");
  await changeLanguage(page, "Anna Petrova", "ru");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${lessonUrl}/call`);
  await page.getByRole("button", { name: "Войти в звонок" }).click();
  const video = page.getByLabel("Камера: Anna Petrova");
  await expectPlaying(video);
  await markElement(video);
  await page.screenshot({ path: testInfo.outputPath("phone-video.png") });

  const toggle = (name: string) => page.getByRole("button", { name, exact: true });
  const panel = (name: string) => page.getByRole("region", { name, exact: true });
  await toggle("План").click();
  await expect(panel("План")).toBeInViewport();
  await toggle("Чат").click();
  await expect(panel("Чат")).toBeInViewport();
  await expect(panel("План")).toBeHidden();
  await expect(toggle("План")).toHaveAttribute("aria-pressed", "false");
  await expect(video).toBeInViewport();
  await expect(toggle("Выйти из звонка")).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("phone-panel-ru.png") });

  await toggle("Чат").click();
  await expect(panel("Чат")).toBeHidden();
  await expect(video).toHaveAttribute("data-marked", "yes");
  await expectPlaying(video);
});

test("the tutor mutes a student, removes them and lets them back, and disconnecting closes the call", async ({
  browser,
}, testInfo) => {
  const { studentCardId, tutorContext, tutorPage, studentPage } = await startCall(browser);
  const manage = tutorPage.getByRole("button", { name: "Manage Mia Novak" });
  await expect(findParticipant(studentPage, "Anna Petrova")).toBeVisible();
  await expect(studentPage.getByRole("button", { name: /^Manage/ })).toBeHidden();

  await manage.click();
  await tutorPage.screenshot({ path: testInfo.outputPath("menu.png"), fullPage: true });
  await tutorPage.getByRole("menuitem", { name: "Mute microphone" }).click();
  await expect(studentPage.getByText("Your microphone was turned off")).toBeVisible();
  await expect(findParticipant(tutorPage, "Mia Novak").getByLabel("Microphone is off")).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("muted.png"), fullPage: true });
  await studentPage.getByRole("button", { name: "Turn on microphone" }).click();
  await expect(findParticipant(tutorPage, "Mia Novak").getByLabel("Microphone is on")).toBeVisible();

  await manage.click();
  await tutorPage.getByRole("menuitem", { name: "Remove from the call" }).click();
  await expect(studentPage.getByText("The tutor removed you from this call.")).toBeVisible();
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeHidden();
  await expect(tutorPage.getByText("Mia Novak was removed from the call")).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("removed-tutor.png"), fullPage: true });
  await studentPage.screenshot({ path: testInfo.outputPath("removed-student.png"), fullPage: true });

  await studentPage.waitForTimeout(LIVEKIT_TOKEN_REVOCATION_MS);
  await tutorPage.getByRole("button", { name: "Let back in" }).click();
  await joinButton(studentPage).click();
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeVisible();

  const managementPage = await tutorContext.newPage();
  await managementPage.goto(`/students/${studentCardId}`);
  await managementPage.getByRole("button", { name: "Disconnect", exact: true }).click();
  await managementPage.getByRole("alertdialog").getByRole("button", { name: "Disconnect", exact: true }).click();
  await expect(studentPage.getByRole("alert").filter({ hasText: "There is no such call" })).toBeVisible();
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeHidden();
});

test("a participant returns by themselves after the connection is lost, and the others stay in the call", async ({
  browser,
}, testInfo) => {
  const { tutor, student, lessonUrl } = await createLesson();
  const [tutorPage, studentPage] = await Promise.all([browser.newPage(), browser.newPage()]);
  const sockets: WebSocketRoute[] = [];
  let isOffline = false;
  await studentPage.routeWebSocket(/:7880/, (socket) => {
    if (isOffline) {
      void socket.close();
      return;
    }
    socket.connectToServer();
    sockets.push(socket);
  });
  await enterCall(tutorPage, tutor.email, lessonUrl);
  await enterCall(studentPage, student.email, lessonUrl);
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeVisible();
  await studentPage.getByRole("button", { name: "Turn off microphone" }).click();
  const planPanel = studentPage.getByRole("region", { name: "Plan", exact: true });
  await studentPage.getByRole("button", { name: "Plan", exact: true }).click();
  await expect(planPanel).toBeVisible();

  isOffline = true;
  await Promise.all(sockets.map((socket) => socket.close()));
  await expect(studentPage.getByText("Returning you to the call…")).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("reconnecting.png"), fullPage: true });
  await expect(studentPage.getByRole("group", { name: "Call controls" })).toBeHidden({ timeout: 30_000 });
  await expect(planPanel).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("rejoining.png"), fullPage: true });
  await expectPlaying(tutorPage.getByLabel("Camera: Anna Petrova"));
  isOffline = false;

  await expectPlaying(studentPage.getByLabel("Camera: Anna Petrova"));
  await expect(studentPage.getByRole("button", { name: "Turn on microphone" })).toBeVisible();
  await expectPlaying(tutorPage.getByLabel("Camera: Mia Novak"));
  await expect(findParticipant(tutorPage, "Mia Novak").getByLabel("Microphone is off")).toBeVisible();
});

test("the tutor ends the call for everyone", async ({ browser }, testInfo) => {
  const { lessonUrl, tutorPage, studentPage } = await startCall(browser, { startsInMinutes: -1 });
  await expect(studentPage.getByRole("button", { name: "End for everyone" })).toBeHidden();

  await tutorPage.getByRole("button", { name: "End for everyone" }).click();
  const dialog = tutorPage.getByRole("alertdialog", { name: "End the call for everyone?" });
  await expect(dialog).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("end-dialog.png") });
  await dialog.getByRole("button", { name: "Stay in the call" }).click();
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeVisible();

  await tutorPage.getByRole("button", { name: "End for everyone" }).click();
  await tutorPage.route("**/call/end", (route) => route.abort());
  await dialog.getByRole("button", { name: "End the call" }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await tutorPage.unroute("**/call/end");
  await dialog.getByRole("button", { name: "End the call" }).click();

  await expect(tutorPage).toHaveURL(lessonUrl);
  await expect(studentPage.getByText("This call is over")).toBeVisible();
  await expect(joinButton(studentPage)).toBeHidden();
  await studentPage.screenshot({ path: testInfo.outputPath("ended-student.png"), fullPage: true });

  await tutorPage.goto(`${lessonUrl}/call`);
  await joinButton(tutorPage).click();
  await joinButton(studentPage).click();
  await expect(findParticipant(tutorPage, "Mia Novak")).toBeVisible();
});

test("students are warned when the tutor leaves, until the tutor returns", async ({ browser }, testInfo) => {
  const { tutorPage, studentPage } = await startCall(browser);
  const warning = studentPage.getByText("The tutor has left the call");

  await tutorPage.getByRole("button", { name: "Leave the call" }).click();
  await expect(warning).toBeVisible();
  await expect(tutorPage.getByText("if the tutor doesn’t return")).toBeVisible();
  await studentPage.screenshot({ path: testInfo.outputPath("tutor-away.png"), fullPage: true });
  await joinButton(tutorPage).click();
  await expect(warning).toBeHidden();
  await expect(findParticipant(studentPage, "Anna Petrova")).toBeVisible();

  await tutorPage.goto("/dashboard");
  await expect(warning).toBeVisible({ timeout: 10_000 });
});

test("the call closes when the tutor has been away for 10 minutes", async ({ page }) => {
  const { student, lessonId, lessonUrl } = await createLesson({ startsInMinutes: -20 });
  const sessionId = randomUUID();
  await withDatabase((db) =>
    db.insert(callSessionTable).values({
      id: sessionId,
      lessonId,
      startedAt: new Date(Date.now() - 20 * MINUTE_MS),
      tutorLeftAt: new Date(Date.now() - 10 * MINUTE_MS),
    }),
  );
  await enterCall(page, student.email, lessonUrl);
  await expect(page.getByText("The tutor has left the call")).toBeVisible();

  await withDatabase((db) =>
    db.insert(outboxTable).values({ id: randomUUID(), kind: "call.checkTutor", data: { sessionId } }),
  );

  await expect(page.getByText("This call is over")).toBeVisible({ timeout: 10_000 });
  await expect(joinButton(page)).toBeHidden();
});

test("students raise hands, and the tutor sees the queue and lowers them", async ({ browser }, testInfo) => {
  test.setTimeout(60_000);
  const leo = await createUser("student", "Leo Brown");
  const lesson = await createLesson({ classmate: { id: leo.id, name: "Leo Brown" } });
  const [tutorPage, miaPage, leoPage] = await Promise.all([
    browser.newPage(),
    browser.newPage(),
    browser.newPage({ viewport: { width: 390, height: 844 } }),
  ]);
  for (const [page, { email }] of [
    [tutorPage, lesson.tutor],
    [miaPage, lesson.student],
    [leoPage, leo],
  ] as const) {
    await openAs(page, email, `${lesson.lessonUrl}/call`);
    await page.getByRole("button", { name: "Turn off camera" }).click();
    await joinButton(page).click();
    await expect(page.getByRole("group", { name: "Call controls" })).toBeVisible();
  }
  const queue = tutorPage.getByRole("region", { name: "Raised hands" });
  const raise = (page: Page) => page.getByRole("button", { name: "Raise hand" });
  await expect(raise(tutorPage)).toBeHidden();

  await raise(leoPage).click();
  await expect(queue.getByRole("listitem")).toHaveText([/1\. Leo Brown/]);
  await raise(miaPage).click();
  await expect(queue.getByRole("listitem")).toHaveText([/1\. Leo Brown/, /2\. Mia Novak/]);
  await expect(findParticipant(miaPage, "Leo Brown")).toContainText("Hand raised");
  await expect(miaPage.getByRole("region", { name: "Raised hands" })).toBeHidden();
  await tutorPage.getByRole("button", { name: "Whiteboards", exact: true }).click();
  await tutorPage.getByRole("button", { name: "Enlarge: Whiteboards" }).click();
  await expect(queue).toBeInViewport({ ratio: 0.99 });
  await tutorPage.getByRole("button", { name: "Whiteboards", exact: true }).click();
  await tutorPage.screenshot({ path: testInfo.outputPath("hands-tutor.png"), fullPage: true });
  await leoPage.screenshot({ path: testInfo.outputPath("hands-phone.png"), fullPage: true });
  await tutorPage.setViewportSize({ width: 390, height: 844 });
  await tutorPage.screenshot({ path: testInfo.outputPath("hands-tutor-phone.png"), fullPage: true });

  await queue.getByRole("button", { name: "Lower hand: Leo Brown" }).click();
  await expect(queue.getByRole("listitem")).toHaveText([/1\. Mia Novak/]);
  await expect(raise(leoPage)).toBeVisible();
  await miaPage.getByRole("button", { name: "Lower hand" }).click();
  await expect(queue).toBeHidden();

  await tutorPage.setViewportSize({ width: 1280, height: 720 });
  await tutorPage.goto("/dashboard");
  await changeLanguage(tutorPage, "Anna Petrova", "ru");
  await tutorPage.setViewportSize({ width: 390, height: 844 });
  await tutorPage.goto(`${lesson.lessonUrl}/call`);
  await tutorPage.getByRole("button", { name: "Войти в звонок" }).click();
  await raise(leoPage).click();
  await expect(tutorPage.getByRole("region", { name: "Поднятые руки" })).toContainText("Leo Brown");
  await tutorPage.screenshot({ path: testInfo.outputPath("hands-tutor-phone-russian.png"), fullPage: true });
});
