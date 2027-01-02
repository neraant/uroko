import { expect, type Page, test } from "@playwright/test";
import { createDirectChat, openChat, sendFiles } from "./chat-helpers";
import { changeLanguage } from "./helpers";
import { AUDIO_FILE, DAMAGED_PDF_FILE, PDF_FILE, TEXT_FILE } from "./sample-files";

async function openNewChat(page: Page): Promise<string> {
  const { tutor, path } = await createDirectChat();
  await openChat(page, tutor, path);
  return path;
}

const open = async (page: Page, name: string) => {
  await page.getByRole("button", { name, exact: true }).click();
  return page.getByRole("dialog", { name });
};

test("images, PDFs and audio open without leaving the page", async ({ page }, testInfo) => {
  const path = await openNewChat(page);
  const photoFile = { name: "Homework.png", mimeType: "image/png", buffer: await page.screenshot() };
  await sendFiles(page, [photoFile, PDF_FILE, AUDIO_FILE]);

  const image = await open(page, "Homework.png");
  await expect(image.getByRole("button", { name: "Zoom in" })).toBeEnabled();
  await page.screenshot({ path: testInfo.outputPath("image.png") });
  const photo = image.getByRole("region", { name: "Homework.png" });
  const fittedHeight = await photo.evaluate((element) => element.scrollHeight);
  await image.getByRole("button", { name: "Zoom in" }).click();
  expect(await photo.evaluate((element) => element.scrollHeight)).toBeGreaterThan(fittedHeight * 1.4);
  await page.screenshot({ path: testInfo.outputPath("image-zoomed.png") });
  await image.getByRole("button", { name: "Close" }).click();

  const pdf = await open(page, "Exercises.pdf");
  await expect(pdf.getByText("Unit 1. Present Perfect")).toBeVisible();
  await expect(pdf.getByRole("group", { name: "Page 1", exact: true }).locator("canvas")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("pdf.png") });

  const lastPage = pdf.getByRole("group", { name: "Page 12" });
  await expect(lastPage.locator("canvas")).toHaveCount(0);
  await lastPage.scrollIntoViewIfNeeded();
  await expect(lastPage.locator("canvas")).toBeVisible();
  await pdf.getByRole("button", { name: "Zoom in" }).click();
  await expect(lastPage).toBeInViewport();
  await page.keyboard.press("Escape");

  const audio = await open(page, "Listening.wav");
  const player = audio.getByLabel("Listening.wav").and(page.locator("audio"));
  await expect.poll(() => player.evaluate((element: HTMLAudioElement) => element.duration)).toBe(8);
  await page.screenshot({ path: testInfo.outputPath("audio.png") });
  await page.keyboard.press("Escape");

  await expect(page).toHaveURL(path);
});

test("a file opened while its message is being sent stays open", async ({ page }) => {
  await openNewChat(page);
  let deliver = () => {};
  const isDelivered = new Promise<void>((resolve) => (deliver = resolve));
  await page.route("**/api/rpc/chat/send", async (route) => {
    await isDelivered;
    await route.continue();
  });
  await sendFiles(page, [PDF_FILE]);
  await expect(page.getByRole("img", { name: "Sending" })).toBeVisible();

  const pdf = await open(page, "Exercises.pdf");
  await expect(pdf.getByText("Unit 1. Present Perfect")).toBeVisible();
  deliver();
  await expect(page.getByRole("img", { name: "Sent", exact: true, includeHidden: true })).toHaveCount(1);
  await expect(pdf.getByText("Unit 1. Present Perfect")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(pdf).toBeHidden();
  await expect(page.getByRole("button", { name: "Exercises.pdf" })).toBeFocused();
});

test("other files are downloaded, and a damaged one offers a download", async ({ page }, testInfo) => {
  await openNewChat(page);
  await sendFiles(page, [TEXT_FILE, DAMAGED_PDF_FILE]);

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Vocabulary.txt" }).click();
  expect((await download).suggestedFilename()).toBe("Vocabulary.txt");

  const damaged = await open(page, "Damaged.pdf");
  await expect(damaged.getByRole("alert")).toContainText("We couldn’t open this file");
  await page.screenshot({ path: testInfo.outputPath("damaged.png") });

  const damagedDownload = page.waitForEvent("download");
  await damaged.getByRole("alert").getByRole("link", { name: "Download" }).click();
  expect((await damagedDownload).suggestedFilename()).toBe("Damaged.pdf");
});

test("the viewer fits a phone and speaks Russian", async ({ page }, testInfo) => {
  await openNewChat(page);
  await sendFiles(page, [PDF_FILE, DAMAGED_PDF_FILE]);
  await changeLanguage(page, "James Miller", "ru");
  await page.setViewportSize({ width: 390, height: 844 });

  const pdf = await open(page, "Exercises.pdf");
  await expect(pdf.getByRole("group", { name: "Страница 1", exact: true }).locator("canvas")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("phone-pdf.png") });
  await page.keyboard.press("Escape");

  const damaged = await open(page, "Damaged.pdf");
  await expect(damaged.getByRole("alert")).toContainText("Не удалось открыть файл");
  await page.screenshot({ path: testInfo.outputPath("phone-damaged.png") });
  await page.keyboard.press("Escape");

  await expect(damaged).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath("phone-chat.png") });
  await page.getByRole("tab", { name: "Материалы" }).click();
  await expect(page.getByRole("list", { name: "Файлы и ссылки" }).getByRole("listitem")).toHaveCount(2);
  await page.screenshot({ path: testInfo.outputPath("phone-materials.png") });
});
