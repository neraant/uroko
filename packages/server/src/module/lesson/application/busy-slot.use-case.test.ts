import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { BusySlotErrorCode } from "@workspace/contract/lesson/busy-slot.error-code";
import { updateBusySlotInputSchema } from "@workspace/contract/lesson/busy-slot.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { busySlotTable } from "@workspace/database/schema/lesson.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CreateBusySlotUseCase } from "#src/module/lesson/application/create-busy-slot.use-case";
import { DeleteBusySlotUseCase } from "#src/module/lesson/application/delete-busy-slot.use-case";
import { UpdateBusySlotUseCase } from "#src/module/lesson/application/update-busy-slot.use-case";
import { BusySlotDrizzleRepository } from "#src/module/lesson/infrastructure/busy-slot.drizzle.repository";

const tutor: ActorType = { userId: "tutor-1", email: "tutor@example.com", name: "Tutor", role: UserRole.Tutor };
const otherTutor: ActorType = { userId: "tutor-2", email: "other@example.com", name: "Other", role: UserRole.Tutor };
const admin: ActorType = { userId: "admin-1", email: "admin@example.com", name: "Admin", role: UserRole.Admin };
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });
const at = (time: string) => new Date(`2027-03-01T${time}:00Z`);
const DAY = { startsAt: at("00:00"), endsAt: at("23:59") };
const DENTIST = { title: "Dentist", startsAt: at("10:00"), endsAt: at("11:00") };

describe("busy time", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let busySlots: BusySlotDrizzleRepository;
  let create: CreateBusySlotUseCase;
  let update: UpdateBusySlotUseCase;
  let remove: DeleteBusySlotUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    await database.db
      .insert(userTable)
      .values([tutor, otherTutor, admin].map(({ userId, email, name, role }) => ({ id: userId, email, name, role })));
    busySlots = new BusySlotDrizzleRepository(database.db);
    create = new CreateBusySlotUseCase(busySlots);
    update = new UpdateBusySlotUseCase(busySlots);
    remove = new DeleteBusySlotUseCase(busySlots);
  });

  beforeEach(async () => {
    await database.db.delete(busySlotTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  it("is created, moved and deleted by the tutor", async () => {
    const slot = await create.execute(toScope(tutor), DENTIST);
    expect(await busySlots.listInRange(tutor.userId, DAY)).toEqual([slot]);

    const moved = { ...slot, title: null, startsAt: at("12:00"), endsAt: at("12:30") };
    await update.execute(toScope(tutor), moved);
    expect(await busySlots.listInRange(tutor.userId, DAY)).toEqual([moved]);

    await remove.execute(toScope(tutor), { id: slot.id });
    expect(await busySlots.listInRange(tutor.userId, DAY)).toEqual([]);
  });

  it("appears in every range it crosses and in none it only touches", async () => {
    const slot = await create.execute(toScope(tutor), DENTIST);
    const listBetween = (startsAt: string, endsAt: string) =>
      busySlots.listInRange(tutor.userId, { startsAt: at(startsAt), endsAt: at(endsAt) });

    expect(await listBetween("10:30", "10:40")).toEqual([slot]);
    expect(await listBetween("09:00", "10:00")).toEqual([]);
    expect(await listBetween("11:00", "12:00")).toEqual([]);
  });

  it("belongs to the workspace: an admin changes it there, another tutor cannot", async () => {
    const slot = await create.execute(toScope(admin, tutor), DENTIST);
    const attempts = [
      update.execute(toScope(otherTutor), { ...slot, title: "Stolen" }),
      remove.execute(toScope(otherTutor), { id: slot.id }),
    ];

    for (const attempt of attempts) {
      await expect(attempt).rejects.toMatchObject({ code: BusySlotErrorCode.NotFound });
    }
    expect(await busySlots.listInRange(tutor.userId, DAY)).toEqual([slot]);
    expect(await busySlots.listInRange(otherTutor.userId, DAY)).toEqual([]);
  });

  it("cannot end before it starts", () => {
    const slot = { id: crypto.randomUUID(), title: null, startsAt: at("11:00"), endsAt: at("11:00") };

    expect(updateBusySlotInputSchema.safeParse(slot).error?.issues).toMatchObject([{ path: ["endsAt"] }]);
  });
});
