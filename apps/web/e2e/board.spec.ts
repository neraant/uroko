import { expect, type Page, test } from "@playwright/test";
import { signIn, signUp } from "./helpers";

type PointType = readonly [x: number, y: number];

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
