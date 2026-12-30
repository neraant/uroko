import { expect, test } from "@playwright/test";
import { attachFiles, createDirectChat, openChat, openChatInNewWindow } from "./chat-helpers";
import { createUser, signIn } from "./helpers";

const STORAGE = "**/api/dev-storage/**";
const LINK = "https://example.com/unit-1";
const NOTES_FILE = { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") };

test("a file is uploaded again after a failure, sent, and kept in the materials", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  const { tutor, student, path } = await createDirectChat();
  await openChat(page, student, path);
  const tutorPage = await openChatInNewWindow(browser, tutor, path);
  const upload = page.getByRole("list", { name: "Files", exact: true }).getByRole("listitem");
  const send = page.getByRole("button", { name: "Send", exact: true });

  let failUpload = () => {};
  const isFailing = new Promise<void>((resolve) => (failUpload = resolve));
  await page.route(STORAGE, async (route) => {
    await isFailing;
    await route.abort();
  });
  await attachFiles(page, [NOTES_FILE]);
  await expect(upload.getByRole("progressbar", { name: "Uploading notes.txt" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("uploading.png") });

  failUpload();
  await expect(upload.getByRole("alert")).toHaveText("No connection. Check your internet and try again.");
  await send.click();
  await expect(page.getByText("Wait until the files are uploaded, and remove those that failed.")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("failed.png") });

  await page.unroute(STORAGE);
  await upload.getByRole("button", { name: "Try again" }).click();
  await expect(upload.getByRole("status")).toHaveText("Uploaded");
  await page.getByRole("textbox", { name: "Message" }).fill(`My answers to ${LINK}.`);
  await send.click();
  await expect(upload).toHaveCount(0);

  const received = tutorPage.getByRole("log").getByRole("listitem").filter({ hasText: "My answers" });
  await expect(received.getByRole("link", { name: LINK })).toHaveAttribute("href", LINK);
  const address = (await received.getByRole("link", { name: "notes.txt" }).getAttribute("href")) ?? "";
  const opened = await tutorPage.request.get(address);
  expect(await opened.text()).toBe("hello");
  expect(opened.headers()["content-disposition"]).toContain('attachment; filename="notes.txt"');
  await tutorPage.screenshot({ path: testInfo.outputPath("received.png") });

  await tutorPage.getByRole("tab", { name: "Materials" }).click();
  const materials = tutorPage.getByRole("list", { name: "Files and links" }).getByRole("listitem");
  await expect(materials).toHaveCount(2);
  await expect(materials.filter({ hasText: "notes.txt" })).toContainText("Mia Novak");
  await expect(materials.getByRole("link", { name: LINK })).toBeVisible();
  await tutorPage.screenshot({ path: testInfo.outputPath("materials.png") });

  const outsider = await browser.newPage();
  expect((await outsider.request.get(address)).status()).toBe(401);
  await signIn(outsider, (await createUser("tutor", "Eve")).email);
  await outsider.waitForURL("/dashboard");
  expect((await outsider.request.get(address)).status()).toBe(404);
});

test("unsuitable files are refused with an explanation before the upload", async ({ page }, testInfo) => {
  const { tutor, path } = await createDirectChat();
  await openChat(page, tutor, path);

  await page.locator("input[type=file]").evaluate((input: HTMLInputElement) => {
    const { items, files } = new DataTransfer();
    items.add(new File([new Uint8Array(50 * 1024 * 1024 + 1)], "film.mp4"));
    items.add(new File(["x"], "program.exe"));
    items.add(new File([], "empty.pdf"));
    input.files = files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });

  await expect(page.getByRole("list", { name: "Files", exact: true }).getByRole("alert")).toHaveText([
    "This file is too large. Files can be up to 50 MB.",
    /^This type of file is not supported/,
    "This file is empty. Choose another one.",
  ]);
  await expect(page.getByRole("button", { name: "Try again" })).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath("refused-phone.png") });
});
