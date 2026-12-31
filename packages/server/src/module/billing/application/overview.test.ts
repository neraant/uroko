import { createRouterClient } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { BillingErrorCode } from "@workspace/contract/billing/billing.error-code";
import { ReminderErrorCode } from "@workspace/contract/billing/reminder.error-code";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chargeTable, paymentTable } from "@workspace/database/schema/billing.schema";
import { notificationTable } from "@workspace/database/schema/notification.schema";
import { profileTable } from "@workspace/database/schema/profile.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestApp } from "#src/app/app.testing";
import { createLogger } from "#src/shared/log/app.logger";

const toActor = (id: string, role: ActorType["role"]): ActorType => ({
  userId: id,
  email: `${id}@example.com`,
  name: id,
  role,
});
const tutor = toActor("tutor-1", UserRole.Tutor);
const otherTutor = toActor("tutor-2", UserRole.Tutor);
const mia = toActor("mia", UserRole.Student);
const leo = toActor("leo", UserRole.Student);
const admin = toActor("admin-1", UserRole.Admin);
const people = [tutor, otherTutor, mia, leo, admin];

const MIA = "00000000-0000-4000-8000-000000000101";
const LEO = "00000000-0000-4000-8000-000000000102";
const NO_ACCOUNT = "00000000-0000-4000-8000-000000000103";
const FOREIGN = "00000000-0000-4000-8000-000000000104";
const MARCH = { from: "2026-03-01", to: "2026-03-31" };
const DAY_MS = 24 * 60 * 60_000;

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let app: ReturnType<typeof createTestApp>;

const as = (actor: ActorType, workspace = actor) =>
  createRouterClient(app.modules.billing.router, {
    context: {
      headers: new Headers(),
      logger: createLogger("silent"),
      openScope: () => Promise.resolve({ actor, workspace }),
    },
  });

beforeAll(async () => {
  database = await createTestDatabase();
  const { db } = database;
  app = createTestApp(db);
  await db.insert(userTable).values(people.map(({ userId, ...user }) => ({ id: userId, ...user })));
  await db.insert(profileTable).values({ userId: tutor.userId, locale: "en", timeZone: "Asia/Tokyo" });
});

beforeEach(async () => {
  const { db } = database;
  await db.delete(notificationTable);
  await db.delete(studentTable);
  await db.insert(studentTable).values([
    { id: MIA, tutorId: tutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
    { id: LEO, tutorId: tutor.userId, userId: leo.userId, name: "Leo", currency: "GBP" },
    { id: NO_ACCOUNT, tutorId: tutor.userId, name: "Zoe", currency: "EUR", archivedAt: new Date() },
    { id: FOREIGN, tutorId: otherTutor.userId, userId: mia.userId, name: "Mia", currency: "EUR" },
  ]);
});

afterAll(async () => {
  await database.drop();
});

type RecordType = { studentId: string; amount: number; currency?: CurrencyType };

async function charge({ currency = "EUR", ...record }: RecordType & { discount?: number }, chargedAt: string) {
  await database.db
    .insert(chargeTable)
    .values({ ...record, id: crypto.randomUUID(), kind: "manual", currency, chargedAt: new Date(chargedAt) });
}

async function pay({ currency = "EUR", ...record }: RecordType & { deletedAt?: Date }, paidOn: string) {
  await database.db
    .insert(paymentTable)
    .values({ ...record, id: crypto.randomUUID(), currency, paidOn, method: "cash" });
}

describe("a student's balances", () => {
  it("are one for each tutor, never added up, and only their own", async () => {
    await charge({ studentId: MIA, amount: 50_00 }, "2026-03-01T10:00:00Z");
    await pay({ studentId: FOREIGN, amount: 20_00 }, "2026-03-02");
    await charge({ studentId: LEO, amount: 40_00, currency: "GBP" }, "2026-03-01T10:00:00Z");

    const accounts = await as(mia).listAccounts();

    expect(accounts).toHaveLength(2);
    expect(accounts).toEqual(
      expect.arrayContaining([
        { studentId: MIA, tutorName: tutor.name, currency: "EUR", balance: -50_00 },
        { studentId: FOREIGN, tutorName: otherTutor.name, currency: "EUR", balance: 20_00 },
      ]),
    );
    await expect(as(tutor).listAccounts()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("debts", () => {
  it("lists every student in debt, archived ones too, and never adds up different currencies", async () => {
    await charge({ studentId: MIA, amount: 50_00 }, "2026-03-01T10:00:00Z");
    await pay({ studentId: MIA, amount: 20_00 }, "2026-03-02");
    await charge({ studentId: NO_ACCOUNT, amount: 15_00 }, "2026-03-01T10:00:00Z");
    await charge({ studentId: LEO, amount: 40_00, currency: "GBP" }, "2026-03-01T10:00:00Z");
    await charge({ studentId: FOREIGN, amount: 99_00 }, "2026-03-01T10:00:00Z");

    expect(await as(tutor).listDebts()).toEqual({
      debts: [
        { studentId: LEO, studentName: "Leo", amount: 40_00, currency: "GBP", reminder: "available" },
        { studentId: MIA, studentName: "Mia", amount: 30_00, currency: "EUR", reminder: "available" },
        { studentId: NO_ACCOUNT, studentName: "Zoe", amount: 15_00, currency: "EUR", reminder: "no_account" },
      ],
      totals: [
        { currency: "EUR", amount: 45_00 },
        { currency: "GBP", amount: 40_00 },
      ],
    });
  });

  it("leaves out students who paid everything or more", async () => {
    await charge({ studentId: MIA, amount: 50_00 }, "2026-03-01T10:00:00Z");
    await pay({ studentId: MIA, amount: 50_00 }, "2026-03-02");
    await pay({ studentId: LEO, amount: 10_00, currency: "GBP" }, "2026-03-02");

    expect(await as(tutor).listDebts()).toEqual({ debts: [], totals: [] });
  });
});

describe("a period", () => {
  it("counts charges by the day in the tutor's time zone, after the discount, by currency", async () => {
    await charge({ studentId: MIA, amount: 1_00 }, "2026-02-28T14:59:59Z");
    await charge({ studentId: MIA, amount: 20_00, discount: 5_00 }, "2026-02-28T15:00:00Z");
    await charge({ studentId: NO_ACCOUNT, amount: 30_00 }, "2026-03-31T14:59:59Z");
    await charge({ studentId: MIA, amount: 2_00 }, "2026-03-31T15:00:00Z");
    await charge({ studentId: FOREIGN, amount: 99_00 }, "2026-03-10T10:00:00Z");
    await pay({ studentId: MIA, amount: 4_00 }, "2026-02-28");
    await pay({ studentId: MIA, amount: 10_00 }, "2026-03-01");
    await pay({ studentId: MIA, amount: 7_00 }, "2026-03-31");
    await pay({ studentId: MIA, amount: 3_00, deletedAt: new Date() }, "2026-03-15");
    await pay({ studentId: LEO, amount: 8_00, currency: "GBP" }, "2026-03-15");

    expect(await as(tutor).getPeriodTotals(MARCH)).toEqual([
      { currency: "EUR", charged: 45_00, received: 17_00 },
      { currency: "GBP", charged: 0, received: 8_00 },
    ]);
  });

  it("lists only the tutor's own payments that were not deleted, oldest first", async () => {
    await pay({ studentId: LEO, amount: 8_00, currency: "GBP" }, "2026-03-31");
    await pay({ studentId: MIA, amount: 10_00 }, "2026-03-01");
    await pay({ studentId: MIA, amount: 3_00, deletedAt: new Date() }, "2026-03-15");
    await pay({ studentId: MIA, amount: 4_00 }, "2026-04-01");
    await pay({ studentId: FOREIGN, amount: 99_00 }, "2026-03-15");

    const payments = await as(tutor).listPeriodPayments(MARCH);

    expect(payments.map(({ paidOn, studentName, amount }) => [paidOn, studentName, amount])).toEqual([
      ["2026-03-01", "Mia", 10_00],
      ["2026-03-31", "Leo", 8_00],
    ]);
  });

  it("is closed for a student and shows an administrator the open workspace", async () => {
    await pay({ studentId: MIA, amount: 10_00 }, "2026-03-01");

    for (const read of [as(mia).listDebts(), as(mia).getPeriodTotals(MARCH), as(mia).listPeriodPayments(MARCH)]) {
      await expect(read).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    expect(await as(admin, tutor).listPeriodPayments(MARCH)).toHaveLength(1);
  });
});

describe("a debt reminder", () => {
  beforeEach(() => charge({ studentId: MIA, amount: 50_00 }, "2026-03-01T10:00:00Z"));

  const listReminders = () => database.db.select().from(notificationTable);
  const readReminderState = async () => (await as(tutor).listDebts()).debts[0]?.reminder;

  it("tells the student the amount and is then marked as sent", async () => {
    await as(tutor).remindDebtor({ studentId: MIA });

    expect(await listReminders()).toMatchObject([
      {
        userId: mia.userId,
        studentId: MIA,
        type: "paymentReminder",
        data: { tutorName: tutor.name, debts: [{ amount: 50_00, currency: "EUR" }] },
      },
    ]);
    expect(await readReminderState()).toBe("sent_today");
  });

  it("is sent once a day even when two are requested at the same time", async () => {
    const results = await Promise.allSettled([
      as(tutor).remindDebtor({ studentId: MIA }),
      as(tutor).remindDebtor({ studentId: MIA }),
    ]);

    expect(results.map(({ status }) => status).toSorted()).toEqual(["fulfilled", "rejected"]);
    expect(results.find(({ status }) => status === "rejected")).toMatchObject({
      reason: { data: { code: ReminderErrorCode.AlreadySent } },
    });
    expect(await listReminders()).toHaveLength(1);
  });

  it("can be sent again on the next day", async () => {
    await as(tutor).remindDebtor({ studentId: MIA });
    await database.db
      .update(notificationTable)
      .set({ uniqueKey: "yesterday", createdAt: new Date(Date.now() - DAY_MS) });

    expect(await readReminderState()).toBe("available");
    await as(tutor).remindDebtor({ studentId: MIA });
    expect(await listReminders()).toHaveLength(2);
  });

  it("is refused without a debt, without an account and after the student is disconnected", async () => {
    await charge({ studentId: NO_ACCOUNT, amount: 5_00 }, "2026-03-01T10:00:00Z");
    const refusal = (studentId: string) =>
      as(tutor)
        .remindDebtor({ studentId })
        .catch((error: unknown) => error);

    expect(await refusal(LEO)).toMatchObject({ data: { code: ReminderErrorCode.NoDebt } });
    expect(await refusal(NO_ACCOUNT)).toMatchObject({ data: { code: ReminderErrorCode.NoAccount } });
    await database.db.update(studentTable).set({ disconnectedAt: new Date() });
    expect(await refusal(MIA)).toMatchObject({ data: { code: ReminderErrorCode.NoAccount } });
    expect(await listReminders()).toEqual([]);
  });

  it("is refused for a student of another tutor", async () => {
    await charge({ studentId: FOREIGN, amount: 5_00 }, "2026-03-01T10:00:00Z");

    await expect(as(tutor).remindDebtor({ studentId: FOREIGN })).rejects.toMatchObject({
      data: { code: BillingErrorCode.StudentNotFound },
    });
    await expect(as(mia).remindDebtor({ studentId: MIA })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await listReminders()).toEqual([]);
  });
});
