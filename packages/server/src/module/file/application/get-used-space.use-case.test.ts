import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { fileLinkTable } from "@workspace/database/schema/file-link.schema";
import { fileTable } from "@workspace/database/schema/file.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import {
  recordingChunkTable,
  recordingSegmentTable,
  recordingTable,
} from "@workspace/database/schema/recording.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GetUsedSpaceUseCase } from "#src/module/file/application/get-used-space.use-case";
import { FileSpaceDrizzleRepository } from "#src/module/file/infrastructure/file-space.drizzle.repository";
import { createRecordingModule } from "#src/module/recording/recording.api";

const toActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = toActor("tutor", UserRole.Tutor);
const otherTutor = toActor("other-tutor", UserRole.Tutor);
const newTutor = toActor("new-tutor", UserRole.Tutor);
const student = toActor("student", UserRole.Student);
const admin = toActor("admin", UserRole.Admin);

const GIGABYTE = 1_000_000_000;

describe("GetUsedSpaceUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let useCase: GetUsedSpaceUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db
      .insert(userTable)
      .values([tutor, otherTutor, newTutor, student, admin].map(({ userId, ...user }) => ({ id: userId, ...user })));
    const recordings = createRecordingModule({ db: database.db });
    useCase = new GetUsedSpaceUseCase(new FileSpaceDrizzleRepository(database.db), () => recordings.api);

    await insertFile({ ownerId: tutor.userId, size: 3 * GIGABYTE });
    await insertFile({ ownerId: tutor.userId, uploadedBy: student.userId, size: 200 });
    await insertFile({ ownerId: tutor.userId, size: 5000, isAttached: false });
    await insertFile({ ownerId: otherTutor.userId, size: 7 });
    await insertRecording(tutor.userId, { fileSizes: [4 * GIGABYTE, 10], chunkSizes: [1, 2] });
    await insertRecording(tutor.userId, { fileSizes: [100], chunkSizes: [] });
    await insertRecording(otherTutor.userId, { fileSizes: [], chunkSizes: [9] });
  });

  afterAll(async () => {
    await database.drop();
  });

  type SampleFileType = { ownerId: string; size: number; uploadedBy?: string; isAttached?: boolean };

  async function insertFile({ isAttached = true, ...file }: SampleFileType) {
    const id = randomUUID();
    await database.db
      .insert(fileTable)
      .values({ id, storageKey: id, name: "file.txt", contentType: "text/plain", status: "ready", ...file });
    if (isAttached) {
      const { lessonId } = await insertLesson(file.ownerId);
      await database.db.insert(fileLinkTable).values({ id: randomUUID(), fileId: id, lessonId });
    }
  }

  async function insertLesson(tutorId: string) {
    const [studentId, lessonId, now] = [randomUUID(), randomUUID(), new Date()];
    const endsAt = new Date(now.getTime() + 60_000);
    await database.db.insert(studentTable).values({ id: studentId, tutorId, name: "Student", currency: "EUR" });
    await database.db
      .insert(lessonTable)
      .values({ id: lessonId, tutorId, studentId, startsAt: now, endsAt, format: "uroko" });
    return { lessonId };
  }

  async function insertRecording(tutorId: string, sizes: { fileSizes: number[]; chunkSizes: number[] }) {
    const [recordingId, unassembledId] = [randomUUID(), randomUUID()];
    const { lessonId } = await insertLesson(tutorId);
    const segment = { recordingId, tabId: "tab", contentType: "video/webm" };
    const now = new Date();

    await database.db.insert(recordingTable).values({ id: recordingId, lessonId });
    await database.db.insert(recordingSegmentTable).values([
      { ...segment, id: unassembledId, position: 1 },
      ...sizes.fileSizes.map((fileSize, index) => ({
        ...segment,
        id: randomUUID(),
        position: index + 2,
        fileKey: randomUUID(),
        fileSize,
        assembledAt: now,
      })),
    ]);
    if (sizes.chunkSizes.length > 0) {
      await database.db.insert(recordingChunkTable).values(
        sizes.chunkSizes.map((size, index) => ({
          segmentId: unassembledId,
          number: index + 1,
          storageKey: randomUUID(),
          size,
          durationMs: 1000,
        })),
      );
    }
  }

  it("counts the tutor's files and recordings separately, with students' files and unassembled chunks but without unsent files", async () => {
    expect(await useCase.execute({ actor: tutor, workspace: tutor })).toEqual({
      filesBytes: 3 * GIGABYTE + 200,
      recordingsBytes: 4 * GIGABYTE + 113,
    });
  });

  it("keeps the space of another tutor apart and shows an admin the open workspace", async () => {
    const otherSpace = { filesBytes: 7, recordingsBytes: 9 };

    expect(await useCase.execute({ actor: otherTutor, workspace: otherTutor })).toEqual(otherSpace);
    expect(await useCase.execute({ actor: admin, workspace: otherTutor })).toEqual(otherSpace);
  });

  it("is zero for a tutor without files", async () => {
    expect(await useCase.execute({ actor: newTutor, workspace: newTutor })).toEqual({
      filesBytes: 0,
      recordingsBytes: 0,
    });
  });
});
