import { randomUUID } from "node:crypto";
import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { LessonStatusType } from "@workspace/contract/lesson/lesson.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";

const toActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = toActor("tutor-1", UserRole.Tutor);
const otherTutor = toActor("tutor-2", UserRole.Tutor);
const mia = toActor("mia", UserRole.Student);
const admin = toActor("admin-1", UserRole.Admin);
const people = [tutor, otherTutor, mia, admin];
const NOTHING_DONE = { hasStudent: false, hasLesson: false, hasInvitation: false, studentToInviteId: null };

describe("first steps of a tutor", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: ReturnType<typeof createTestApp>;

  const as = (actor: ActorType, workspace = actor) => {
    const context = {
      headers: new Headers(),
      logger: createLogger("silent"),
      openScope: () => Promise.resolve({ actor, workspace }),
    };
    return {
      dashboard: createRouterClient(app.modules.dashboard.router, { context }),
      invitation: createRouterClient(app.modules.invitation.router, { context }),
    };
  };

  async function addStudent(owner: ActorType, card: Partial<typeof studentTable.$inferInsert> = {}): Promise<string> {
    const id = randomUUID();
    await database.db.insert(studentTable).values({ id, tutorId: owner.userId, name: "Mia", currency: "EUR", ...card });
    return id;
  }

  async function addLesson(studentId: string, status: LessonStatusType, owner = tutor): Promise<void> {
    const startsAt = new Date("2027-03-01T10:00:00Z");
    const endsAt = new Date("2027-03-01T11:00:00Z");
    await database.db
      .insert(lessonTable)
      .values({ id: randomUUID(), tutorId: owner.userId, studentId, startsAt, endsAt, format: "uroko", status });
  }

  beforeAll(async () => {
    database = await createTestDatabase();
    app = createTestApp(database.db);
    await database.db.insert(userTable).values(people.map(({ userId, ...user }) => ({ id: userId, ...user })));
  });

  beforeEach(async () => {
    await database.db.delete(lessonTable);
    await database.db.delete(studentTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  it("are all ahead for a new tutor, whatever other tutors have done", async () => {
    const foreignId = await addStudent(otherTutor);
    await addLesson(foreignId, "scheduled", otherTutor);
    await as(otherTutor).invitation.create({ id: foreignId, email: null, locale: "en" });

    expect(await as(tutor).dashboard.firstSteps()).toEqual(NOTHING_DONE);
  });

  it("are done one by one and disappear after the last one", async () => {
    const studentId = await addStudent(tutor);
    expect(await as(tutor).dashboard.firstSteps()).toEqual({
      ...NOTHING_DONE,
      hasStudent: true,
      studentToInviteId: studentId,
    });

    await addLesson(studentId, "scheduled");
    expect(await as(tutor).dashboard.firstSteps()).toMatchObject({ hasLesson: true, hasInvitation: false });

    await as(tutor).invitation.create({ id: studentId, email: null, locale: "en" });
    expect(await as(tutor).dashboard.firstSteps()).toBeNull();
  });

  it("disappear once a lesson has taken place, even if nobody was invited", async () => {
    await addLesson(await addStudent(tutor), "completed");

    expect(await as(tutor).dashboard.firstSteps()).toBeNull();
  });

  it("offer to invite only a student who is studying and has no account", async () => {
    await addStudent(tutor, { name: "Archived", archivedAt: new Date() });
    await addStudent(tutor, { name: "Disconnected", disconnectedAt: new Date() });
    expect(await as(tutor).dashboard.firstSteps()).toMatchObject({ hasStudent: true, studentToInviteId: null });

    const activeId = await addStudent(tutor, { name: "Zoe" });
    expect(await as(tutor).dashboard.firstSteps()).toMatchObject({ studentToInviteId: activeId });
  });

  it("count a connected student as invited", async () => {
    await addStudent(tutor, { userId: mia.userId });

    expect(await as(tutor).dashboard.firstSteps()).toMatchObject({ hasInvitation: true, studentToInviteId: null });
  });

  it("are open to an admin in the tutor's workspace and closed to a student", async () => {
    await addStudent(tutor);

    expect(await as(admin, tutor).dashboard.firstSteps()).toMatchObject({ hasStudent: true });
    await expect(as(mia).dashboard.firstSteps()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
