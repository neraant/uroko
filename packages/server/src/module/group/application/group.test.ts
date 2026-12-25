import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { GroupErrorCode } from "@workspace/contract/group/group.error-code";
import type { GroupMemberInputType } from "@workspace/contract/group/group.schema";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { TransactionType } from "@workspace/database/client";
import { userTable } from "@workspace/database/schema/auth.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AddGroupMemberUseCase } from "#src/module/group/application/add-group-member.use-case";
import { CreateGroupUseCase } from "#src/module/group/application/create-group.use-case";
import { GetGroupUseCase } from "#src/module/group/application/get-group.use-case";
import { ListGroupsUseCase } from "#src/module/group/application/list-groups.use-case";
import { SetMemberPriceUseCase } from "#src/module/group/application/set-member-price.use-case";
import { UpdateGroupUseCase } from "#src/module/group/application/update-group.use-case";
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
const toScope = (actor: ActorType): ScopeType => ({ actor, workspace: actor });

const FIELDS = { name: "English A2", subject: "English", lessonPrice: 15_00, currency: "EUR" } as const;

const euro = randomUUID();
const zloty = randomUUID();
const archived = randomUUID();
const foreign = randomUUID();

describe("groups", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let createGroup: CreateGroupUseCase;
  let updateGroup: UpdateGroupUseCase;
  let addMember: AddGroupMemberUseCase;
  let setPrice: SetMemberPriceUseCase;
  let getGroup: GetGroupUseCase;
  let listGroups: ListGroupsUseCase;
  let events: AppEventType[];

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db
      .insert(userTable)
      .values([tutor, otherTutor].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    await db.insert(studentTable).values([
      { id: euro, tutorId: tutor.userId, name: "Leo", currency: "EUR" },
      { id: zloty, tutorId: tutor.userId, name: "Ola", currency: "PLN" },
      { id: archived, tutorId: tutor.userId, name: "Max", currency: "EUR", archivedAt: new Date() },
      { id: foreign, tutorId: otherTutor.userId, name: "Eva", currency: "EUR" },
    ]);

    const deps = { db, publish: () => Promise.resolve(), modules: () => modules };
    const modules = {
      student: createStudentModule(deps),
      group: createGroupModule(deps),
      lesson: createLessonModule(deps),
      profile: createProfileModule(deps),
    };
    const students = modules.student.api;
    const bus = createTransactionalEventBus<TransactionType>();
    const remember = (event: AppEventType) => Promise.resolve(void events.push(event));
    bus.subscribe({ "group.created": remember, "group.memberAdded": remember });
    const transaction = createGroupTransaction({ db, publish: bus.publish, bindStudents: students.bindTo });
    const groups = new GroupDrizzleRepository(db);
    createGroup = new CreateGroupUseCase(transaction);
    updateGroup = new UpdateGroupUseCase(transaction);
    addMember = new AddGroupMemberUseCase(transaction);
    setPrice = new SetMemberPriceUseCase(transaction);
    getGroup = new GetGroupUseCase(groups, () => students);
    listGroups = new ListGroupsUseCase(groups);
  });

  beforeEach(() => {
    events = [];
  });

  afterAll(async () => {
    await database.drop();
  });

  const create = async (members: GroupMemberInputType[] = [], currency: CurrencyType = FIELDS.currency) =>
    (await createGroup.execute(toScope(tutor), { ...FIELDS, currency, members })).id;

  const readPrices = async (id: string) =>
    Object.fromEntries(
      (await getGroup.execute(toScope(tutor), { id })).members.map(({ name, personalPrice }) => [name, personalPrice]),
    );

  it("creates a group with members and their personal prices", async () => {
    const id = await create([
      { studentId: euro, lessonPrice: null },
      { studentId: zloty, lessonPrice: 60_00 },
    ]);

    expect(await getGroup.execute(toScope(tutor), { id })).toMatchObject(FIELDS);
    expect(await readPrices(id)).toEqual({ Leo: null, Ola: 60_00 });
    expect(events).toEqual([{ type: "group.created", actorId: tutor.userId, groupId: id }]);
  });

  it.each([
    ["another tutor's student", foreign],
    ["an archived student", archived],
  ])("does not let %s in", async (_name, studentId) => {
    const id = await create();
    const member = { studentId, lessonPrice: 10_00 };
    events = [];

    await expect(create([member])).rejects.toMatchObject({ code: GroupErrorCode.StudentNotFound });
    await expect(addMember.execute(toScope(tutor), { id, ...member })).rejects.toMatchObject({
      code: GroupErrorCode.StudentNotFound,
    });
    expect(await readPrices(id)).toEqual({});
    expect(events).toEqual([]);
  });

  it("never leaves a student with another currency without a personal price", async () => {
    const required = { code: GroupErrorCode.PersonalPriceRequired };
    const id = await create([{ studentId: euro, lessonPrice: null }]);
    const scope = toScope(tutor);

    await expect(create([{ studentId: zloty, lessonPrice: null }])).rejects.toMatchObject(required);
    await expect(addMember.execute(scope, { id, studentId: zloty, lessonPrice: null })).rejects.toMatchObject(required);
    await addMember.execute(scope, { id, studentId: zloty, lessonPrice: 60_00 });
    await expect(setPrice.execute(scope, { id, studentId: zloty, lessonPrice: null })).rejects.toMatchObject(required);
    await expect(updateGroup.execute(scope, { id, ...FIELDS, currency: "PLN" })).rejects.toMatchObject(required);

    expect(await getGroup.execute(scope, { id })).toMatchObject({ currency: "EUR" });
    expect(await readPrices(id)).toEqual({ Leo: null, Ola: 60_00 });

    await setPrice.execute(scope, { id, studentId: euro, lessonPrice: 14_00 });
    await updateGroup.execute(scope, { id, ...FIELDS, currency: "PLN" });
    await setPrice.execute(scope, { id, studentId: zloty, lessonPrice: null });
    expect(await readPrices(id)).toEqual({ Leo: 14_00, Ola: null });
  });

  it("adds a student once when the request is repeated", async () => {
    const id = await create();
    events = [];

    const results = await Promise.allSettled(
      Array.from({ length: 4 }, () => addMember.execute(toScope(tutor), { id, studentId: euro, lessonPrice: null })),
    );

    const failures = results.filter((result) => result.status === "rejected");
    expect(failures).toHaveLength(3);
    for (const { reason } of failures) {
      expect(reason).toMatchObject({ code: GroupErrorCode.MemberExists });
    }
    expect(events).toEqual([{ type: "group.memberAdded", actorId: tutor.userId, groupId: id, studentId: euro }]);
  });

  it("does not show or change another tutor's group", async () => {
    const id = await create([{ studentId: euro, lessonPrice: null }]);
    const scope = toScope(otherTutor);
    const attempts = [
      getGroup.execute(scope, { id }),
      updateGroup.execute(scope, { id, ...FIELDS, name: "Stolen" }),
      addMember.execute(scope, { id, studentId: foreign, lessonPrice: null }),
      setPrice.execute(scope, { id, studentId: euro, lessonPrice: 1 }),
    ];

    for (const result of await Promise.allSettled(attempts)) {
      expect(result).toMatchObject({ status: "rejected", reason: { code: GroupErrorCode.NotFound } });
    }
    expect(await getGroup.execute(toScope(tutor), { id })).toMatchObject(FIELDS);
    expect(await readPrices(id)).toEqual({ Leo: null });
    expect((await listGroups.execute(scope, { limit: 100 })).items).toEqual([]);
  });
});
