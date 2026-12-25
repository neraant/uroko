import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { boardPermissionTable, boardTable, lessonBoardTable } from "@workspace/database/schema/board.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { lessonParticipantTable, lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { BoardAccess } from "#src/module/board/application/board.access";
import { BoardDrizzleRepository } from "#src/module/board/infrastructure/board.drizzle.repository";
import { createGroupModule } from "#src/module/group/group.api";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createProfileModule } from "#src/module/profile/profile.api";
import { createStudentModule } from "#src/module/student/student.api";
import { ForbiddenError, NotFoundError } from "#src/shared/error/app.error";

const HOUR_MS = 3_600_000;

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const mia: ActorType = { userId: "mia", email: "mia@example.com", name: "Mia", role: UserRole.Student };
const leo: ActorType = { userId: "leo", email: "leo@example.com", name: "Leo", role: UserRole.Student };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

type AttachmentType = Partial<typeof lessonBoardTable.$inferInsert>;

describe("BoardAccess", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let access: BoardAccess;
  let boardId: string;
  let miaId: string;
  let leoId: string;
  let groupId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db.insert(userTable).values(
      [tutor, mia, leo, admin].map(({ userId, email, name, role }) => ({
        id: userId,
        email,
        name,
        role,
      })),
    );
  });

  beforeEach(async () => {
    const { db } = database;
    const deps = { db, modules: () => modules };
    const modules = {
      student: createStudentModule(deps),
      group: createGroupModule(deps),
      lesson: createLessonModule(deps),
      profile: createProfileModule(deps),
    };
    access = new BoardAccess(new BoardDrizzleRepository(db), () => modules.lesson.api);

    await db.delete(lessonTable);
    await db.delete(groupTable);
    await db.delete(studentTable);
    [boardId, miaId, leoId, groupId] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    await db.insert(boardTable).values({ id: boardId, tutorId: tutor.userId, name: "Board" });
    await db.insert(studentTable).values([
      { id: miaId, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
      { id: leoId, tutorId: tutor.userId, userId: leo.userId, name: "Leo", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: groupId, tutorId: tutor.userId, name: "A2", lessonPrice: 15_00, currency: "EUR" });
    await db.insert(groupMemberTable).values([miaId, leoId].map((studentId) => ({ groupId, studentId })));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await database.drop();
  });

  async function attachToGroupLesson(
    status: "scheduled" | "completed" | "cancelled",
    attachment: AttachmentType = { isOpenToStudents: true },
  ): Promise<void> {
    const lessonId = randomUUID();
    const startsAt = new Date();
    await database.db.insert(lessonTable).values({
      id: lessonId,
      tutorId: tutor.userId,
      groupId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + HOUR_MS),
      format: "uroko",
      status,
    });
    await database.db
      .insert(lessonParticipantTable)
      .values([miaId, leoId].map((studentId) => ({ lessonId, studentId, price: 15_00, currency: "EUR" })));
    await database.db.insert(lessonBoardTable).values({ lessonId, boardId, ...attachment });
  }

  const leaveGroup = (studentId: string) =>
    database.db.delete(groupMemberTable).where(eq(groupMemberTable.studentId, studentId));

  async function readRights(actor: ActorType, workspace = actor): Promise<"none" | "view" | "draw"> {
    try {
      const { canDraw } = await access.requireView(toScope(actor, workspace), boardId);
      return canDraw ? "draw" : "view";
    } catch (err) {
      expect(err).toMatchObject({ code: BoardErrorCode.NotFound });
      return "none";
    }
  }

  it("closes a board to a student until the tutor opens it in their lesson", async () => {
    expect(await readRights(mia)).toBe("none");

    await attachToGroupLesson("scheduled", { isOpenToStudents: false });
    expect(await readRights(mia)).toBe("none");

    await attachToGroupLesson("scheduled");
    expect(await readRights(mia)).toBe("draw");
    expect(await readRights(admin, mia)).toBe("draw");
    expect(await readRights(admin)).toBe("none");
  });

  it("lets the same people listen to the channel, and nobody by a broken ID", async () => {
    await attachToGroupLesson("scheduled");
    await leaveGroup(leoId);

    expect(await access.canView(toScope(mia), boardId)).toBe(true);
    expect(await access.canView(toScope(leo), boardId)).toBe(false);
    expect(await access.canView(toScope(tutor), "not-an-id")).toBe(false);
  });

  it("is view only after the lesson until the tutor allows drawing again", async () => {
    await attachToGroupLesson("completed");
    expect(await readRights(mia)).toBe("view");

    await attachToGroupLesson("scheduled", { isOpenToStudents: false, isDrawableAfterLesson: true });
    expect(await readRights(mia)).toBe("view");

    await attachToGroupLesson("completed", { isOpenToStudents: true, isDrawableAfterLesson: true });
    expect(await readRights(mia)).toBe("draw");
  });

  it("lets the tutor stop everyone and make an exception for one student", async () => {
    await attachToGroupLesson("scheduled");
    await database.db.update(boardTable).set({ isDrawingEnabled: false }).where(eq(boardTable.id, boardId));
    await database.db.insert(boardPermissionTable).values({ boardId, studentId: leoId, canDraw: true });

    expect(await readRights(mia)).toBe("view");
    expect(await readRights(leo)).toBe("draw");
    expect(await readRights(tutor)).toBe("draw");
    await expect(access.requireDraw(toScope(mia), boardId)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("closes the board to a removed member and to a disconnected student, and an archived one only looks", async () => {
    await attachToGroupLesson("scheduled");
    const updateMia = (changes: Partial<typeof studentTable.$inferInsert>) =>
      database.db.update(studentTable).set(changes).where(eq(studentTable.id, miaId));

    await leaveGroup(leoId);
    expect(await readRights(leo)).toBe("none");

    await updateMia({ archivedAt: new Date() });
    expect(await readRights(mia)).toBe("view");

    await updateMia({ disconnectedAt: new Date() });
    expect(await readRights(mia)).toBe("none");
  });

  it("stops drawing at once when the rights are forgotten, and within 5 seconds otherwise", async () => {
    await attachToGroupLesson("scheduled");
    for (const actor of [mia, leo]) {
      await access.requireDraw(toScope(actor), boardId);
    }

    await leaveGroup(miaId);
    access.forgetRights();
    await expect(access.requireDraw(toScope(mia), boardId)).rejects.toBeInstanceOf(NotFoundError);

    await access.requireDraw(toScope(leo), boardId);
    await leaveGroup(leoId);
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 5000 });
    await expect(access.requireDraw(toScope(leo), boardId)).rejects.toBeInstanceOf(NotFoundError);
  });
});
