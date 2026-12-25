import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { GroupErrorCode } from "@workspace/contract/group/group.error-code";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RemoveGroupMemberUseCase } from "#src/module/group/application/remove-group-member.use-case";
import { createGroupModule } from "#src/module/group/group.api";
import {
  createGroupTransaction,
  GroupDrizzleRepository,
} from "#src/module/group/infrastructure/group.drizzle.repository";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createProfileModule } from "#src/module/profile/profile.api";
import { createStudentModule } from "#src/module/student/student.api";
import type { AppEventType } from "#src/shared/event/app.event";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

describe("RemoveGroupMemberUseCase", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let groups: GroupDrizzleRepository;
  let useCase: RemoveGroupMemberUseCase;
  let events: AppEventType[];
  let groupId: string;
  let studentId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([tutor, otherTutor, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    const deps = { db, publish: () => Promise.resolve(), modules: () => modules };
    const modules = {
      student: createStudentModule(deps),
      group: createGroupModule(deps),
      lesson: createLessonModule(deps),
      profile: createProfileModule(deps),
    };
    groups = new GroupDrizzleRepository(database.db);
    const bus = createTransactionalEventBus<TransactionType>();
    bus.subscribe({ "group.memberRemoved": (event) => Promise.resolve(void events.push(event)) });
    useCase = new RemoveGroupMemberUseCase(
      createGroupTransaction({ db, publish: bus.publish, bindStudents: modules.student.api.bindTo }),
    );
  });

  beforeEach(async () => {
    events = [];
    groupId = randomUUID();
    studentId = randomUUID();
    await database.db
      .insert(studentTable)
      .values({ id: studentId, tutorId: tutor.userId, name: "Mia", currency: "EUR" });
    await groups.insert({
      id: groupId,
      tutorId: tutor.userId,
      name: "A2",
      subject: null,
      lessonPrice: 15_00,
      currency: "EUR",
      createdAt: new Date(),
    });
    await groups.insertMembers(groupId, [{ studentId, lessonPrice: null }]);
  });

  afterAll(async () => {
    await database.drop();
  });

  it("removes a member once and tells the other modules who did it", async () => {
    const removals = await Promise.allSettled(
      Array.from({ length: 3 }, () => useCase.execute(toScope(admin, tutor), { id: groupId, studentId })),
    );

    const failures = removals.filter((result) => result.status === "rejected");
    expect(failures).toHaveLength(2);
    for (const { reason } of failures) {
      expect(reason).toMatchObject({ code: GroupErrorCode.MemberNotFound });
    }
    expect(await groups.listMembers(groupId)).toEqual([]);
    expect(events).toEqual([{ type: "group.memberRemoved", actorId: admin.userId, groupId, studentId }]);
  });

  it("does not open another tutor's group", async () => {
    await expect(useCase.execute(toScope(otherTutor), { id: groupId, studentId })).rejects.toMatchObject({
      code: GroupErrorCode.NotFound,
    });

    expect(await groups.listMembers(groupId)).toHaveLength(1);
    expect(events).toEqual([]);
  });
});
