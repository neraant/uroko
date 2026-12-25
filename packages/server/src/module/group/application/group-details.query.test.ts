import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ListGroupOptionsUseCase } from "#src/module/group/application/list-group-options.use-case";
import { createGroupModule, type GroupApiType } from "#src/module/group/group.api";
import { GroupDetailsDrizzleRepository } from "#src/module/group/infrastructure/group-details.drizzle.repository";
import { createLessonModule } from "#src/module/lesson/lesson.api";
import { createProfileModule } from "#src/module/profile/profile.api";
import { createStudentModule } from "#src/module/student/student.api";
import { createTransactionalEventBus } from "#src/shared/event/event.bus";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const toScope = (actor: ActorType): ScopeType => ({ actor, workspace: actor });

const GROUP_ID = randomUUID();
const LEO_ID = randomUUID();
const SOFIA_ID = randomUUID();
const MIA_ID = randomUUID();

describe("group for other modules", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let groups: GroupApiType;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    const deps = { db, publish: createTransactionalEventBus().publish, modules: () => modules };
    const modules = {
      student: createStudentModule(deps),
      group: createGroupModule(deps),
      lesson: createLessonModule(deps),
      profile: createProfileModule(deps),
    };
    groups = modules.group.api;

    await db
      .insert(userTable)
      .values([tutor, otherTutor].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    await db.insert(studentTable).values([
      { id: LEO_ID, tutorId: tutor.userId, name: "Leo", currency: "EUR" },
      { id: SOFIA_ID, tutorId: tutor.userId, name: "Sofia", currency: "PLN", archivedAt: new Date() },
      { id: MIA_ID, tutorId: tutor.userId, name: "Mia", currency: "EUR" },
    ]);
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "A2", lessonPrice: 15_00, currency: "EUR" });
    await db.insert(groupMemberTable).values([
      { groupId: GROUP_ID, studentId: LEO_ID },
      { groupId: GROUP_ID, studentId: SOFIA_ID, lessonPrice: 0 },
    ]);
  });

  afterAll(async () => {
    await database.drop();
  });

  it("gives a personal price, even a free one, in the currency of the student", async () => {
    expect(await groups.find(GROUP_ID)).toEqual({
      id: GROUP_ID,
      tutorId: tutor.userId,
      name: "A2",
      lessonPrice: 15_00,
      currency: "EUR",
      members: [
        { studentId: LEO_ID, name: "Leo", personalPrice: null, isArchived: false },
        { studentId: SOFIA_ID, name: "Sofia", personalPrice: { price: 0, currency: "PLN" }, isArchived: true },
      ],
    });
  });

  it("does not open or offer the group to another tutor", async () => {
    const listOptions = new ListGroupOptionsUseCase(new GroupDetailsDrizzleRepository(database.db));

    expect(await groups.findOfTutor(tutor.userId, GROUP_ID)).toMatchObject({ id: GROUP_ID });
    expect(await groups.findOfTutor(otherTutor.userId, GROUP_ID)).toBeNull();
    expect(await listOptions.execute(toScope(tutor))).toHaveLength(1);
    expect(await listOptions.execute(toScope(otherTutor))).toEqual([]);
  });

  it("sees a member removed earlier in the same transaction", async () => {
    await database.db.insert(groupMemberTable).values({ groupId: GROUP_ID, studentId: MIA_ID });

    const { inside, groupIds, members } = await database.db.transaction(async (tx) => {
      await tx.delete(groupMemberTable).where(eq(groupMemberTable.studentId, MIA_ID));
      const bound = groups.bindTo(tx);
      return {
        inside: await bound.isMember(GROUP_ID, MIA_ID),
        groupIds: await bound.listGroupIds(MIA_ID),
        members: (await bound.find(GROUP_ID))?.members,
      };
    });

    expect(inside).toBe(false);
    expect(groupIds).toEqual([]);
    expect(await groups.listGroupIds(LEO_ID)).toEqual([GROUP_ID]);
    expect(members?.map(({ name }) => name)).toEqual(["Leo", "Sofia"]);
  });
});
