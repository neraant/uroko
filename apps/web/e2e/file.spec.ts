import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

const STORAGE = "**/api/dev-storage/**";

const textFile = (name: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from("hello") });

test("a failed upload is retried, and only its sender opens the file", async ({ page, browser }, testInfo) => {
  await signUp(page);
  await page.goto("/dev/upload");
  const input = page.getByLabel("Choose files or drop them here");
  const item = page.getByRole("list", { name: "Files" }).getByRole("listitem");

  let failUpload = () => {};
  const isFailing = new Promise<void>((resolve) => (failUpload = resolve));
  await page.route(STORAGE, async (route) => {
    await isFailing;
    await route.abort();
  });
  await input.setInputFiles(textFile("notes.txt"));
  await expect(item.getByRole("progressbar", { name: "Uploading notes.txt" })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("uploading.png") });

  failUpload();
  await expect(item.getByRole("alert")).toHaveText("No connection. Check your internet and try again.");
  await page.screenshot({ path: testInfo.outputPath("failed.png") });

  await page.unroute(STORAGE);
  await item.getByRole("button", { name: "Try again" }).click();
  await expect(item.getByRole("status")).toHaveText("Uploaded");
  await page.screenshot({ path: testInfo.outputPath("uploaded.png") });

  const address = (await item.getByRole("link", { name: "notes.txt" }).getAttribute("href")) ?? "";
  const opened = await page.request.get(address);
  expect(await opened.text()).toBe("hello");
  expect(opened.headers()["content-disposition"]).toContain('attachment; filename="notes.txt"');

  const outsider = await browser.newPage();
  expect((await outsider.request.get(address)).status()).toBe(401);
  await signUp(outsider, "Eve");
  expect((await outsider.request.get(address)).status()).toBe(404);
  await outsider.close();
});

test("unsuitable files are refused with an explanation before the upload", async ({ page }, testInfo) => {
  await signUp(page);
  await page.goto("/dev/upload");

  await page.getByLabel("Choose files or drop them here").evaluate((input: HTMLInputElement) => {
    const { items, files } = new DataTransfer();
    items.add(new File([new Uint8Array(50 * 1024 * 1024 + 1)], "film.mp4"));
    items.add(new File(["x"], "program.exe"));
    items.add(new File([], "empty.pdf"));
    input.files = files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });

  await expect(page.getByRole("list", { name: "Files" }).getByRole("alert")).toHaveText([
    "This file is too large. Files can be up to 50 MB.",
    /^This type of file is not supported/,
    "This file is empty. Choose another one.",
  ]);
  await expect(page.getByRole("button", { name: "Try again" })).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath("refused-phone.png") });
});
