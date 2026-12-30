import { expect, type Page, test } from "@playwright/test";
import { changeLanguage } from "./helpers";
import { addStudent, call, connect, inDays, openAs, PHONE, toHomework } from "./homework-helpers";
import { TEXT_FILE } from "./sample-files";

const PAGE_READY_MS = 15_000;
const SAVE_REVIEW_RPC = "**/api/rpc/homework/saveReview";

const submit = (student: Page, id: string, text: string) =>
  call(student, "POST", `/my-homework/${id}/submission`, { text, fileIds: [] });

test("a tutor returns work with a comment, the student corrects it, and the tutor accepts it", async ({
  browser,
}, testInfo) => {
  test.setTimeout(120_000);
  const shot = (page: Page, name: string) =>
    page.screenshot({ path: testInfo.outputPath(`${name}.png`), fullPage: true });
  const tutor = await openAs(browser, "tutor", "Ada Lovelace");
  const leo = await openAs(browser, "student", "Leo Brown", PHONE);
  const mia = await openAs(browser, "student", "Mia Novak");
  const studentIds = [
    await addStudent(tutor, "Leo Brown"),
    await addStudent(tutor, "Mia Novak"),
    await addStudent(tutor, "Sofia Reed"),
  ];
  await connect(tutor, leo, studentIds[0] ?? "");
  await connect(tutor, mia, studentIds[1] ?? "");
  const { id } = await call<{ id: string }>(tutor, "POST", "/homework", toHomework(studentIds, inDays(2)));

  await tutor.goto("/homework/review");
  await expect(tutor.getByRole("heading", { name: "Nothing to review" })).toBeVisible({ timeout: PAGE_READY_MS });
  await submit(mia, id, "Spring is better.");
  await call(tutor, "PATCH", `/homework/${id}`, toHomework(studentIds, new Date()));
  await submit(leo, id, "Leaves are falling.");

  await tutor.reload();
  const queue = tutor.getByRole("main").getByRole("listitem").filter({ hasText: "Essay about autumn" });
  await expect(queue).toHaveCount(2);
  await expect(queue.nth(0)).toContainText("Mia Novak");
  await expect(queue.nth(0)).not.toContainText("Late");
  await expect(queue.nth(1)).toContainText("Leo Brown");
  await expect(queue.nth(1)).toContainText("Late");
  await shot(tutor, "queue");

  await queue.nth(1).getByRole("link").click();
  await expect(tutor.getByText("Leaves are falling.")).toBeVisible();
  await shot(tutor, "before-review");
  await leo.goto(`/homework/${id}`);
  await expect(leo.getByRole("button", { name: "Withdraw and edit" })).toBeVisible({ timeout: PAGE_READY_MS });
  await tutor.getByRole("button", { name: "Review", exact: true }).click();
  const comment = tutor.getByLabel("Comment");
  await expect(comment).toBeVisible();
  await leo.getByRole("button", { name: "Withdraw and edit" }).click();
  await expect(leo.getByText(/^This work can’t be withdrawn/)).toBeVisible();
  await expect(leo.getByRole("button", { name: "Withdraw and edit" })).toBeHidden();

  await tutor.getByRole("button", { name: "Return for changes" }).click();
  await expect(comment).toHaveAccessibleDescription("Write what to change before you return the work.");
  await shot(tutor, "comment-required");
  await comment.fill("Add an ending, please.");
  await tutor.getByLabel("Grade").fill("7 of 10");
  await tutor.getByLabel("Choose files or drop them here").setInputFiles(TEXT_FILE);
  await expect(tutor.getByText("Uploaded", { exact: true })).toBeVisible({ timeout: PAGE_READY_MS });
  await tutor.getByRole("button", { name: "Save for later" }).click();
  await expect(tutor.getByText("Review saved. Only you can see it.")).toBeVisible();
  await tutor.reload();
  await expect(comment).toHaveValue("Add an ending, please.");
  await expect(tutor.getByLabel("Grade")).toHaveValue("7 of 10");
  await expect(tutor.getByRole("link", { name: "Vocabulary.txt" })).toBeVisible();
  await leo.reload();
  await expect(leo.getByText("Leaves are falling.")).toBeVisible();
  await expect(leo.getByText("Add an ending, please.")).toBeHidden();
  await shot(tutor, "review-saved");

  await tutor.route(SAVE_REVIEW_RPC, (route) => route.abort());
  await tutor.getByRole("button", { name: "Return for changes" }).click();
  await expect(tutor.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(comment).toHaveValue("Add an ending, please.");
  await shot(tutor, "network-error");
  await tutor.unroute(SAVE_REVIEW_RPC);
  await tutor.getByRole("button", { name: "Return for changes" }).click();
  await expect(tutor.getByRole("heading", { name: "Returned for changes" })).toBeVisible();
  await expect(tutor.getByText("Needs changes", { exact: true })).toBeVisible();
  await shot(tutor, "returned");

  await leo.goto("/dashboard");
  await leo.getByRole("button", { name: /^Notifications, \d+ unread$/ }).click();
  await leo
    .getByRole("dialog", { name: "Notifications" })
    .getByRole("link", { name: /^Homework needs changes/ })
    .click();
  await expect(leo).toHaveURL(`/homework/${id}`);
  await expect(leo.getByRole("heading", { name: "Returned for changes" })).toBeVisible();
  await expect(leo.getByText("Add an ending, please.").first()).toBeVisible();
  await expect(leo.getByText("Grade: 7 of 10").first()).toBeVisible();
  await expect(leo.getByLabel("Answer")).toHaveValue("Leaves are falling.");
  await shot(leo, "student-returned");
  expect(await leo.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.viewport.width);
  const { reviewedVersions } = await call<{ reviewedVersions: { review: { files: { id: string }[] } }[] }>(
    leo,
    "GET",
    `/my-homework/${id}`,
  );
  const fileUrl = `/api/files/${reviewedVersions[0]?.review.files[0]?.id}`;
  expect((await leo.request.get(fileUrl)).status()).toBe(200);
  expect((await mia.request.get(fileUrl)).status()).toBe(404);

  await leo.getByLabel("Answer").fill("Leaves are falling. The end.");
  await leo.getByRole("button", { name: "Submit" }).click();
  await expect(leo.getByText("Submitted", { exact: true })).toBeVisible();

  await tutor.getByRole("link", { name: "Back to the queue" }).click();
  await expect(queue).toHaveCount(2);
  await queue.filter({ hasText: "Leo Brown" }).getByRole("link").click();
  await expect(tutor.getByText("Leaves are falling. The end.")).toBeVisible();
  await tutor.getByText(/^Version 1/).click();
  await expect(tutor.getByText("Add an ending, please.")).toBeVisible();
  await tutor.getByRole("button", { name: "Review", exact: true }).click();
  await comment.fill("Now it is complete.");
  await tutor.getByRole("button", { name: "Accept" }).click();
  await expect(tutor.getByRole("heading", { name: "Work accepted" })).toBeVisible();
  await shot(tutor, "accepted");

  await tutor.getByRole("link", { name: "Open the assignment" }).click();
  await expect(tutor.getByText("2 of 3 submitted")).toBeVisible();
  await expect(tutor.getByText("1 late", { exact: true })).toBeVisible();
  const row = (name: string) => tutor.getByRole("main").getByRole("listitem").filter({ hasText: name });
  await expect(row("Leo Brown")).toContainText("Accepted");
  await expect(row("Mia Novak")).toContainText("Submitted");
  await expect(row("Sofia Reed")).toContainText("Assigned");
  await shot(tutor, "assignment");

  await leo.reload();
  await expect(leo.getByRole("heading", { name: "Work accepted" })).toBeVisible();
  await expect(leo.getByText("Now it is complete.")).toBeVisible();
  await leo.setViewportSize({ width: 1280, height: 720 });
  await changeLanguage(leo, "Leo Brown", "ru");
  await leo.setViewportSize(PHONE.viewport);
  await expect(leo.getByRole("heading", { name: "Работа принята" })).toBeVisible();
  await leo.getByText(/^Версия 1/).click();
  await expect(leo.getByText("Add an ending, please.")).toBeVisible();
  await shot(leo, "student-accepted-russian");
});

test("a tutor reviews marked work on a phone in Russian with a keyboard", async ({ browser }, testInfo) => {
  test.setTimeout(60_000);
  const tutor = await openAs(browser, "tutor", "Ada Lovelace");
  const studentId = await addStudent(tutor, "Sofia Reed");
  const { id } = await call<{ id: string }>(tutor, "POST", "/homework", toHomework([studentId], inDays(2)));
  await tutor.goto(`/homework/${id}`);
  await tutor.getByRole("button", { name: "Mark as submitted: Sofia Reed" }).click();
  await tutor.getByRole("link", { name: "Open the work: Sofia Reed" }).click();
  await expect(tutor.getByText(/^You marked it as submitted on/)).toBeVisible();
  await changeLanguage(tutor, "Ada Lovelace", "ru");
  await tutor.setViewportSize(PHONE.viewport);

  await tutor.getByRole("button", { name: "Проверить" }).press("Enter");
  await tutor.getByLabel("Комментарий").focus();
  await tutor.keyboard.type("Good work");
  await tutor.keyboard.press("Tab");
  await tutor.keyboard.type("5");
  await tutor.screenshot({ path: testInfo.outputPath("form-phone-russian.png"), fullPage: true });
  expect(await tutor.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.viewport.width);
  await tutor.getByRole("button", { name: "Принять" }).press("Enter");
  await expect(tutor.getByRole("heading", { name: "Работа принята" })).toBeVisible();
  await expect(tutor.getByText("Оценка: 5")).toBeVisible();
  await tutor.reload();
  await expect(tutor.getByRole("heading", { name: "Работа принята" })).toBeVisible();
  await tutor.screenshot({ path: testInfo.outputPath("accepted-phone-russian.png"), fullPage: true });
});
