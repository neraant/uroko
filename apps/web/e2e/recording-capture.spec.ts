import { writeFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { build } from "esbuild";
import type {} from "./recording/call-lab";

const SCREEN_STOPS_AFTER_MS = 6_000;

test.use({
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
});

test("the recorder mixes the call without animation frames, in chunks that join into one file", async ({
  page,
}, testInfo) => {
  const webRoot = path.resolve(import.meta.dirname, "..");
  const bundle = await build({
    entryPoints: [path.join(webRoot, "e2e/recording/call-lab.ts")],
    tsconfig: path.join(webRoot, "tsconfig.json"),
    bundle: true,
    write: false,
  });

  await page.addInitScript(() => {
    globalThis.requestAnimationFrame = () => 0;
  });
  await page.goto("/sign-in");
  await page.addScriptTag({ content: bundle.outputFiles[0]?.text ?? "" });
  await page.mouse.click(1, 1);

  const call = await page.evaluateHandle(() => globalThis.callLab.startCallLab({ cameras: 2, hasScreen: true }));
  await page.waitForTimeout(SCREEN_STOPS_AFTER_MS);
  await call.evaluate((running) => running.stopScreen());
  await expect.poll(() => call.evaluate(({ chunks }) => chunks.length), { timeout: 15_000 }).toBeGreaterThan(0);

  const { lastChunkNumber } = await call.evaluate((running) => running.stop());
  const { chunks, failures } = await call.evaluate((running) => ({
    chunks: running.chunks,
    failures: running.failures,
  }));
  expect(failures).toEqual([]);
  expect(chunks.map((chunk) => chunk.number)).toEqual(Array.from({ length: lastChunkNumber }, (_, index) => index + 1));
  expect(lastChunkNumber).toBeGreaterThan(1);

  const [withScreen, first, second] = await call.evaluate((running) =>
    globalThis.callLab.readFrames(running.file(), [3, 8, 8.5]),
  );
  for (const [name, frame] of Object.entries({ withScreen, first, second })) {
    await writeFile(testInfo.outputPath(`${name}.png`), Buffer.from(frame?.picture.split(",")[1] ?? "", "base64"));
  }
  const [red = 0, green = 255] = withScreen?.screenPixel ?? [];
  expect(red).toBeGreaterThan(200);
  expect(green).toBeLessThan(50);
  expect(first?.screenPixel[0]).toBeLessThan(100);
  expect(first?.picture).not.toBe(second?.picture);

  expect(await call.evaluate((running) => globalThis.callLab.measureVolume(running.file()))).toBeGreaterThan(0.05);
});
