import { randomUUID } from "node:crypto";
import type { RealtimeEventType } from "@workspace/contract/shared/realtime.schema";
import { CallErrorCode } from "@workspace/contract/call/call.error-code";
import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import { fileTable } from "@workspace/database/schema/file.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, createCallFixture, leo, mia, otherTutor, stranger, tutor } from "#src/app/call.testing";

describe("showing a material to everyone in the call", { timeout: 20_000 }, () => {
  const { realtime, as, input, enter, getDb } = createCallFixture();
  let shown: RealtimeEventType[];

  beforeEach(async () => {
    shown = [];
    await realtime.subscribe({
      channel: `lesson:${input().id}`,
      onEvent: (_, event) => void (event.type === "call.materialShown" && shown.push(event)),
      onInterrupted: () => {},
    });
  });

  async function addFile(owner: typeof tutor, name = "Exercises.pdf"): Promise<string> {
    const id = randomUUID();
    await getDb().insert(fileTable).values({
      id,
      ownerId: owner.userId,
      uploadedBy: owner.userId,
      storageKey: id,
      name,
      contentType: "application/pdf",
      size: 5,
      status: "ready",
    });
    return id;
  }

  const show = (fileId: string, actor: typeof tutor, workspace = actor) =>
    as(actor, workspace).showMaterial({ ...input(), fileId });

  it("tells the call which file to open and who shows it", async () => {
    await enter(tutor);
    const fileId = await addFile(tutor);

    await show(fileId, tutor);

    expect(shown).toEqual([{ type: "call.materialShown", data: { fileId, shownBy: tutor.userId } }]);
  });

  it("is only for the lesson's tutor and an admin, during the call", async () => {
    const fileId = await addFile(tutor);
    await expect(show(fileId, tutor)).rejects.toMatchObject({ data: { code: CallErrorCode.NotOpen } });
    await enter(tutor);

    for (const student of [mia, leo]) {
      await expect(show(fileId, student)).rejects.toMatchObject({ data: { code: CallErrorCode.NotModerator } });
    }
    for (const outsider of [otherTutor, stranger]) {
      await expect(show(fileId, outsider)).rejects.toMatchObject({ data: { code: CallErrorCode.NotFound } });
    }
    expect(shown).toEqual([]);
  });

  it("works in a Google Meet lesson without a call, until it is cancelled", async () => {
    const fileId = await addFile(tutor);
    await getDb().update(lessonTable).set({ format: "meet" });

    await show(fileId, tutor);
    await expect(show(fileId, mia)).rejects.toMatchObject({ data: { code: CallErrorCode.NotModerator } });
    await getDb().update(lessonTable).set({ status: "cancelled" });
    await expect(show(fileId, tutor)).rejects.toMatchObject({ data: { code: CallErrorCode.NotOpen } });

    expect(shown).toHaveLength(1);
  });

  it("refuses a file that the tutor cannot open and one that does not open in the call", async () => {
    await enter(tutor);

    for (const fileId of [await addFile(otherTutor), randomUUID()]) {
      await expect(show(fileId, tutor)).rejects.toMatchObject({ data: { code: FileErrorCode.NotFound } });
      await expect(show(fileId, admin, tutor)).rejects.toMatchObject({ data: { code: FileErrorCode.NotFound } });
    }
    await expect(show(await addFile(tutor, "Words.docx"), tutor)).rejects.toMatchObject({
      data: { code: CallErrorCode.MaterialNotViewable },
    });
    expect(shown).toEqual([]);
  });
});
