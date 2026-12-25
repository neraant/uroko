import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createDatabase } from "@workspace/database/client";
import { boardTable } from "@workspace/database/schema/board.schema";
import { fileLinkTable } from "@workspace/database/schema/file-link.schema";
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

  await attachFile(user.id, 48.2 * 1024 * 1024);
  await page.reload();
  await expect(files).toContainText("48.2 MB");
  await page.screenshot({ path: testInfo.outputPath("used-space.png") });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: testInfo.outputPath("phone.png") });
});

async function attachFile(ownerId: string, size: number): Promise<void> {
  const { db, close } = createDatabase(getTestDatabaseUrl("app_e2e"));
  const [id, boardId] = [randomUUID(), randomUUID()];
  try {
    await db.insert(fileTable).values({
      id,
      ownerId,
      storageKey: id,
      name: "Workbook.pdf",
      contentType: "application/pdf",
      size: Math.round(size),
      status: "ready",
    });
    await db.insert(boardTable).values({ id: boardId, tutorId: ownerId, name: "Board" });
    await db.insert(fileLinkTable).values({ id: randomUUID(), fileId: id, boardId });
  } finally {
    await close();
  }
}
