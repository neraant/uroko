import { expect, type Page, test } from "@playwright/test";
import { changeLanguage, signIn, signUp } from "./helpers";

type PointType = readonly [x: number, y: number];

const PHOTO_COLOR = [200, 30, 90] as const;

const canvas = (page: Page) => page.locator("canvas.interactive");
const status = (page: Page) => page.getByRole("main").getByRole("status");

async function openBoard(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await expect(canvas(page)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Fractions" })).toBeVisible();
}

async function draw(page: Page, tool: string, from: PointType, to: PointType): Promise<void> {
  const box = await canvas(page).boundingBox();
  if (!box) {
    throw new Error("The canvas is not visible");
  }
  await page.getByTitle(new RegExp(`^${tool}`)).click();
  await page.mouse.move(box.x + from[0], box.y + from[1]);
  await page.mouse.down();
  await page.mouse.move(box.x + to[0], box.y + to[1], { steps: 8 });
  await page.mouse.up();
}

// The drawing lives on a canvas, so the test copies everything and reads the clipboard.
async function readShapes(page: Page): Promise<string[]> {
  await page.getByTitle(/^Selection/).click();
  await page.evaluate(() => navigator.clipboard.writeText(""));
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+c");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  await page.keyboard.press("Escape");
  const { elements } = JSON.parse(text || '{"elements":[]}') as { elements: { type: string }[] };
  return elements.map(({ type }) => type).sort();
}

async function expectShapes(page: Page, shapes: string[]): Promise<void> {
  await expect.poll(() => readShapes(page), { timeout: 15_000 }).toEqual(shapes);
}

async function countPhotoPixels(page: Page): Promise<number> {
  return page.locator("canvas.static").evaluate(
    (element, color) => {
      const { width, height } = element as HTMLCanvasElement;
      const pixels = (element as HTMLCanvasElement).getContext("2d")?.getImageData(0, 0, width, height).data ?? [];
      let count = 0;
      for (let index = 0; index < pixels.length; index += 4) {
        if (color.every((value, channel) => Math.abs((pixels[index + channel] ?? 0) - value) < 12)) {
          count++;
        }
      }
      return count;
    },
    [...PHOTO_COLOR, 255],
  );
}

async function createPhoto(page: Page) {
  const base64 = await page.evaluate((color) => {
    const photo = Object.assign(document.createElement("canvas"), { width: 3000, height: 1500 });
    const context = photo.getContext("2d");
    if (context) {
      context.fillStyle = `rgb(${color.join(" ")})`;
      context.fillRect(0, 0, photo.width, photo.height);
    }
    return photo.toDataURL("image/png").split(",")[1] ?? "";
  }, PHOTO_COLOR);
  return { name: "photo.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

test("two people draw together, one loses the connection, and nothing is lost", async ({
  page: ada,
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  const { email } = await signUp(ada);
  const created = await ada.request.post("/api/v1/boards", { data: { name: "Fractions" } });
  const { id } = (await created.json()) as { id: string };
  const url = `/boards/${id}`;

  const miaContext = await browser.newContext({ baseURL: testInfo.project.use.baseURL });
  const mia = await miaContext.newPage();
  await signIn(mia, email);
  await expect(mia).toHaveURL("/dashboard");
  for (const page of [ada, mia]) {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await openBoard(page, url);
  }

  await draw(ada, "Rectangle", [300, 150], [400, 250]);
  await expectShapes(mia, ["rectangle"]);
  await draw(mia, "Ellipse", [450, 150], [550, 250]);
  await expectShapes(ada, ["ellipse", "rectangle"]);

  await miaContext.setOffline(true);
  await draw(mia, "Diamond", [600, 150], [700, 250]);
  await expect(status(mia)).toContainText("No connection");
  await mia.screenshot({ path: testInfo.outputPath("offline.png") });
  await draw(ada, "Arrow", [300, 350], [500, 400]);
  await expect(status(ada)).toHaveText("Saved");

  await miaContext.setOffline(false);
  await expect(status(mia)).toHaveText("Saved", { timeout: 15_000 });
  const everything = ["arrow", "diamond", "ellipse", "rectangle"];
  await expectShapes(mia, everything);
  await expectShapes(ada, everything);
  await ada.screenshot({ path: testInfo.outputPath("together.png") });

  await ada.reload();
  await expect(canvas(ada)).toBeVisible();
  await expectShapes(ada, everything);

  const undo = mia.getByRole("button", { name: "Undo" });
  while (await undo.isEnabled()) {
    await undo.click();
  }
  await expectShapes(ada, ["arrow", "rectangle"]);
  await miaContext.close();
});

test("every tool, an image and a cursor with a name reach the other person", async ({
  page: ada,
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  // Playwright can answer only the older dialog for choosing files.
  await ada.addInitScript(() => Reflect.deleteProperty(window, "showOpenFilePicker"));
  const { name, email } = await signUp(ada);
  const created = await ada.request.post("/api/v1/boards", { data: { name: "Fractions" } });
  const { id } = (await created.json()) as { id: string };
  const url = `/boards/${id}`;

  const miaContext = await browser.newContext({ baseURL: testInfo.project.use.baseURL });
  const mia = await miaContext.newPage();
  await signIn(mia, email);
  await expect(mia).toHaveURL("/dashboard");
  for (const page of [ada, mia]) {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await openBoard(page, url);
  }

  await draw(ada, "Draw", [300, 150], [400, 200]);
  await ada.getByTitle(/^Text/).click();
  await canvas(ada).click({ position: { x: 300, y: 300 } });
  await ada.keyboard.type("Homework");
  await ada.keyboard.press("Escape");
  await expectShapes(mia, ["freedraw", "text"]);
  await draw(ada, "Eraser", [350, 100], [350, 330]);
  await expectShapes(mia, []);

  await ada.getByRole("button", { name: "Sticky note" }).click();
  await ada.keyboard.type("Halves and quarters");
  await ada.keyboard.press("Escape");
  await expectShapes(mia, ["rectangle", "text"]);

  await ada.getByTitle(/^More tools/).click();
  await expect(ada.getByTestId("toolbar-laser")).toBeVisible();
  await ada.screenshot({ path: testInfo.outputPath("more-tools.png") });
  for (const extra of await ada.getByTestId("toolbar-embeddable").all()) {
    await expect(extra).toBeHidden();
  }
  await ada.keyboard.press("Escape");

  await ada.route(/dev-storage/, (route) => route.abort());
  const choosing = ada.waitForEvent("filechooser");
  await ada.getByTitle(/^Insert image/).click();
  await (await choosing).setFiles(await createPhoto(ada));
  const uploads = ada.getByRole("list", { name: "Images being added" });
  await expect(uploads.getByRole("alert")).toBeVisible();
  await ada.screenshot({ path: testInfo.outputPath("upload-failed.png") });
  await ada.unroute(/dev-storage/);
  await uploads.getByRole("button", { name: "Try again" }).click();
  await expect(uploads).toBeHidden();
  await canvas(ada).click({ position: { x: 250, y: 400 } });

  await expectShapes(mia, ["image", "rectangle", "text"]);
  await expect.poll(() => countPhotoPixels(mia)).toBeGreaterThan(5_000);
  await mia.reload();
  await expect(canvas(mia)).toBeVisible();
  await expect.poll(() => countPhotoPixels(mia), { timeout: 15_000 }).toBeGreaterThan(5_000);

  await expectShapes(ada, ["image", "rectangle", "text"]);
  const copied = await ada.request.post("/api/v1/boards", { data: { name: "Fractions" } });
  await openBoard(ada, `/boards/${((await copied.json()) as { id: string }).id}`);
  await ada.getByTitle(/^Selection/).click();
  await canvas(ada).hover({ position: { x: 500, y: 300 } });
  const attached = ada.waitForResponse(/board\/addImage/);
  await ada.keyboard.press("ControlOrMeta+v");
  expect((await attached).ok()).toBe(true);
  await expectShapes(ada, ["image", "rectangle", "text"]);
  await expect(status(ada)).toHaveText("Saved");
  await ada.reload();
  await expect.poll(() => countPhotoPixels(ada), { timeout: 15_000 }).toBeGreaterThan(5_000);
  await openBoard(ada, url);

  const showsCursor = () =>
    mia.locator("canvas.interactive").evaluate((element) => {
      const { width, height } = element as HTMLCanvasElement;
      const pixels = (element as HTMLCanvasElement).getContext("2d")?.getImageData(0, 0, width, height).data;
      return pixels?.some((value) => value > 0) ?? false;
    });
  await canvas(ada).hover({ position: { x: 700, y: 150 } });
  await expect.poll(showsCursor).toBe(true);
  await mia.screenshot({ path: testInfo.outputPath("cursor.png") });
  await ada.goto("/dashboard");
  await expect.poll(showsCursor).toBe(false);

  await changeLanguage(ada, name, "ru");
  await ada.setViewportSize({ width: 390, height: 844 });
  await ada.goto(url);
  await expect(ada.getByRole("button", { name: "Стикер" })).toBeInViewport({ ratio: 1, timeout: 30_000 });
  await expect(ada.getByTitle(/^Выделение/)).toBeInViewport({ ratio: 1 });
  await expect(ada.locator(".App-toolbar__extra-tools-trigger")).toBeInViewport({ ratio: 1 });
  await expect.poll(() => countPhotoPixels(ada), { timeout: 15_000 }).toBeGreaterThan(1_000);
  await ada.screenshot({ path: testInfo.outputPath("phone-ru.png") });
  await miaContext.close();
});
