import { expect, type Page } from "@playwright/test";

const PHOTO_COLOR = [200, 30, 90] as const;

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

export async function countPhotoPixels(page: Page): Promise<number> {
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

export async function createPhoto(page: Page) {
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
