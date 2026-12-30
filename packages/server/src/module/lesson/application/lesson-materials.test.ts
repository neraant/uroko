import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import type { SaveLessonMaterialsInputType } from "@workspace/contract/lesson/lesson-materials.schema";
import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import { LessonFormat } from "@workspace/contract/lesson/lesson.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable } from "@workspace/database/schema/billing.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";

const HOUR_MS = 3_600_000;
const LESSON_NOT_FOUND = { data: { code: LessonErrorCode.NotFound } };

const toActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = toActor("tutor", UserRole.Tutor);
const otherTutor = toActor("other-tutor", UserRole.Tutor);
const mia = toActor("mia", UserRole.Student);
const leo = toActor("leo", UserRole.Student);
const admin = toActor("admin", UserRole.Admin);

const MIA_ID = randomUUID();
const LEO_ID = randomUUID();
const GROUP_ID = randomUUID();

describe("lesson materials", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db);
    await database.db
      .insert(userTable)
      .values([tutor, otherTutor, mia, leo, admin].map(({ userId, ...user }) => ({ id: userId, ...user })));
  });

  beforeEach(async () => {
    const { db } = database;
    await db.delete(fileTable);
    await db.delete(chargeTable);
    await db.delete(lessonTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    await db.insert(studentTable).values([
      { id: MIA_ID, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
      { id: LEO_ID, tutorId: tutor.userId, userId: leo.userId, name: "Leo", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "A2", lessonPrice: 15_00, currency: "EUR" });
    await db.insert(groupMemberTable).values({ groupId: GROUP_ID, studentId: MIA_ID });
  });

  afterAll(async () => {
    await database.drop();
  });

  const createLesson = async (audience: "student" | "group" = "student", startsInHours = 24) => {
    const { id } = await app.lessonsAs(tutor).create({
      studentId: audience === "student" ? MIA_ID : null,
      groupId: audience === "group" ? GROUP_ID : null,
      startsAt: new Date(Date.now() + startsInHours * HOUR_MS),
      durationMinutes: 60,
      price: 20_00,
      format: LessonFormat.InPerson,
    });
    return id;
  };

  const uploadFile = async (owner = tutor): Promise<string> => {
    const id = randomUUID();
    await database.db.insert(fileTable).values({
      id,
      ownerId: owner.userId,
      uploadedBy: owner.userId,
      storageKey: `file/${id}`,
      name: `${id}.pdf`,
      contentType: "application/pdf",
      size: 5,
      status: "ready",
    });
    return id;
  };

  const save = (id: string, input: Partial<SaveLessonMaterialsInputType> = {}, actor = tutor, workspace = actor) =>
    app
      .lessonsAs(actor, workspace)
      .saveMaterials({ id, topic: "Past Simple", plan: "1. Warm-up", fileIds: [], ...input });
  const read = (id: string, actor = tutor) => app.lessonsAs(actor).materials({ id });
  const readFileIds = async (id: string) => (await read(id)).files.map((file) => file.id);
  const openFile = async (fileId: string, actor: ActorType, workspace = actor) => {
    const { status } = await app.modules.file.api.handleOpen({
      request: new Request(`http://localhost:3000/api/files/${fileId}`),
      id: fileId,
      openScope: () => Promise.resolve({ actor, workspace }),
    });
    return status;
  };

  it("shows the student the topic, plan and files, in the order of the tutor", async () => {
    const id = await createLesson();
    const fileIds = [await uploadFile(), await uploadFile(), await uploadFile()].toReversed();

    await save(id, { fileIds });

    const shown = await read(id, mia);
    expect(shown).toMatchObject({ isTutor: false, topic: "Past Simple", plan: "1. Warm-up" });
    expect(shown.files.map((file) => file.id)).toEqual(fileIds);
    expect(await app.lessonsAs(mia).get({ id })).toMatchObject({ topic: "Past Simple" });
    expect(await openFile(fileIds[0] ?? "", mia)).toBe(302);
  });

  it("changes a past lesson too, and an emptied text or a removed file is gone for the student", async () => {
    const id = await createLesson("student", -48);
    const [kept, removed] = [await uploadFile(), await uploadFile()];
    await save(id, { fileIds: [kept, removed] });

    await save(id, { topic: " ", plan: "", fileIds: [kept] });

    expect(await read(id, mia)).toMatchObject({ topic: null, plan: null, files: [{ id: kept }] });
    expect(await openFile(removed, mia)).toBe(404);
  });

  it("lets only the tutor and an admin in their workspace change the materials", async () => {
    const id = await createLesson();
    await save(id, { topic: "By admin" }, admin, tutor);

    await expect(save(id, {}, mia)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(save(id, {}, otherTutor)).rejects.toMatchObject(LESSON_NOT_FOUND);
    expect(await read(id)).toMatchObject({ isTutor: true, topic: "By admin" });
  });

  it("closes the materials and files to outsiders", async () => {
    const id = await createLesson();
    const fileId = await uploadFile();
    await save(id, { fileIds: [fileId] });

    for (const stranger of [otherTutor, leo]) {
      await expect(read(id, stranger)).rejects.toMatchObject(LESSON_NOT_FOUND);
      expect(await openFile(fileId, stranger)).toBe(404);
    }
    expect(await openFile(fileId, admin, tutor)).toBe(302);
  });

  it("closes past lessons of a group to a removed member", async () => {
    const id = await createLesson("group", -48);
    const fileId = await uploadFile();
    await save(id, { fileIds: [fileId] });
    expect(await openFile(fileId, mia)).toBe(302);

    await database.db.delete(groupMemberTable).where(eq(groupMemberTable.studentId, MIA_ID));

    await expect(read(id, mia)).rejects.toMatchObject(LESSON_NOT_FOUND);
    expect(await openFile(fileId, mia)).toBe(404);
  });

  it("keeps the materials open to an archived student and closes them to a disconnected one", async () => {
    const id = await createLesson();
    const fileId = await uploadFile();
    await save(id, { fileIds: [fileId] });
    const updateMia = (changes: Partial<typeof studentTable.$inferInsert>) =>
      database.db.update(studentTable).set(changes).where(eq(studentTable.id, MIA_ID));

    await updateMia({ archivedAt: new Date() });
    expect(await read(id, mia)).toMatchObject({ files: [{ id: fileId }] });
    expect(await openFile(fileId, mia)).toBe(302);

    await updateMia({ disconnectedAt: new Date() });
    await expect(read(id, mia)).rejects.toMatchObject(LESSON_NOT_FOUND);
    expect(await openFile(fileId, mia)).toBe(404);
  });

  it("changes nothing when one of the files belongs to someone else", async () => {
    const id = await createLesson();
    const fileId = await uploadFile();
    await save(id, { fileIds: [fileId] });

    const foreign = save(id, { topic: "Changed", fileIds: [await uploadFile(otherTutor)] });

    await expect(foreign).rejects.toMatchObject({ data: { code: FileErrorCode.NotFound } });
    expect(await read(id)).toMatchObject({ topic: "Past Simple" });
    expect(await readFileIds(id)).toEqual([fileId]);
  });
});
