import { expect, type Page, test } from "@playwright/test";

const open = async (page: Page, name: string) => {
  await page.getByRole("button", { name }).click();
  return page.getByRole("dialog", { name });
};

test("a visitor opens an image, a PDF and audio without leaving the page", async ({ page }, testInfo) => {
  await page.goto("/dev/files");

  const image = await open(page, "Homework photo.svg");
  await expect(image.getByRole("button", { name: "Zoom in" })).toBeEnabled();
  await page.screenshot({ path: testInfo.outputPath("image.png") });
  const photo = image.getByRole("region", { name: "Homework photo.svg" });
  const fittedHeight = await photo.evaluate((element) => element.scrollHeight);
  await image.getByRole("button", { name: "Zoom in" }).click();
  expect(await photo.evaluate((element) => element.scrollHeight)).toBeGreaterThan(fittedHeight * 1.4);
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

  await expect(page).toHaveURL("/dev/files");
});

test("other files are downloaded, and a damaged one offers a download", async ({ page }, testInfo) => {
  await page.goto("/dev/files");

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Vocabulary.csv" }).click();
  expect((await download).suggestedFilename()).toBe("Vocabulary.csv");

  const damaged = await open(page, "Damaged.pdf");
  await expect(damaged.getByRole("alert")).toContainText("We couldn’t open this file");
  await page.screenshot({ path: testInfo.outputPath("damaged.png") });

  const damagedDownload = page.waitForEvent("download");
  await damaged.getByRole("alert").getByRole("link", { name: "Download" }).click();
  expect((await damagedDownload).suggestedFilename()).toBe("Damaged.pdf");
});

test.describe("on a phone in Russian", () => {
  test.use({ locale: "ru-RU", viewport: { width: 390, height: 844 } });

  test("the viewer fits the screen", async ({ page }, testInfo) => {
    await page.goto("/dev/files");

    const pdf = await open(page, "Exercises.pdf");
    await expect(pdf.getByRole("group", { name: "Страница 1", exact: true }).locator("canvas")).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("phone-pdf.png") });
    await page.keyboard.press("Escape");

    const damaged = await open(page, "Damaged.pdf");
    await expect(damaged.getByRole("alert")).toContainText("Не удалось открыть файл");
    await page.screenshot({ path: testInfo.outputPath("phone-damaged.png") });
  });
});
