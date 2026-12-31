import { expect, type Page } from "@playwright/test";

type PointType = readonly [x: number, y: number];

export const canvas = (page: Page) => page.locator("canvas.interactive");

export async function draw(page: Page, tool: string, from: PointType, to: PointType): Promise<void> {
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

export async function expectShapes(page: Page, shapes: string[]): Promise<void> {
  await expect.poll(() => readShapes(page), { timeout: 15_000 }).toEqual(shapes);
}
