import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createDatabase } from "@workspace/database/client";
import { fileTable } from "@workspace/database/schema/file.schema";
import { getTestDatabaseUrl } from "@workspace/database/testing";
import { signUp } from "./helpers";

test("a tutor sees how much space files and recordings take", async ({ page }, testInfo) => {
  await signUp(page);
  const session = await page.request.get("/api/auth/get-session");
  const { user } = (await session.json()) as { user: { id: string } };
  await page.goto("/settings/storage");
  const files = page.getByRole("region", { name: "Files" });
  await expect(files).toContainText("0 bytes");
  await expect(page.getByRole("region", { name: "Recordings" })).toContainText("0 bytes");

  await addFile(user.id, 48_200_000);
  await page.reload();
  await expect(files).toContainText("48.2 MB");
  await page.screenshot({ path: testInfo.outputPath("used-space.png") });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath("phone.png") });
});

async function addFile(ownerId: string, size: number): Promise<void> {
  const { db, close } = createDatabase(getTestDatabaseUrl("app_e2e"));
  const id = randomUUID();
  try {
    await db.insert(fileTable).values({
      id,
      ownerId,
      storageKey: id,
      name: "Workbook.pdf",
      contentType: "application/pdf",
      size,
      status: "ready",
    });
  } finally {
    await close();
  }
}
