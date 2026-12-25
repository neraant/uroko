import { outboxTable } from "@workspace/database/schema/outbox.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createOutboxModule } from "#src/module/outbox/outbox.api";
import { createLogger } from "#src/shared/log/app.logger";
import type { OutboxHandlerType, SweepStepType } from "#src/shared/outbox/outbox.port";
import type { JobTaskType } from "#src/shared/service/job/job.port";
import { EmailNotSentError } from "#src/shared/service/email/email.port";

const START = new Date("2026-03-01T12:00:00.000Z");
const MINUTE = 60_000;
const after = (ms: number) => new Date(START.getTime() + ms);

describe("outbox", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let now: Date;
  let wakes: { task: JobTaskType; at: Date | undefined }[];
  let email: ReturnType<typeof vi.fn<OutboxHandlerType["run"]>>;
  let assembly: ReturnType<typeof vi.fn<OutboxHandlerType["run"]>>;
  let onFailed: ReturnType<typeof vi.fn<NonNullable<OutboxHandlerType["onFailed"]>>>;
  let dueTimes: Date[];
  let sweepRun: ReturnType<typeof vi.fn<SweepStepType["run"]>>;
  let outbox: ReturnType<typeof createOutboxModule>;

  beforeAll(async () => {
    database = await createTestDatabase();
  });

  afterAll(async () => {
    await database.drop();
  });

  beforeEach(async () => {
    await database.db.delete(outboxTable);
    now = START;
    wakes = [];
    dueTimes = [];
    email = vi.fn<OutboxHandlerType["run"]>().mockResolvedValue();
    assembly = vi.fn<OutboxHandlerType["run"]>().mockResolvedValue();
    onFailed = vi.fn<NonNullable<OutboxHandlerType["onFailed"]>>().mockResolvedValue();
    sweepRun = vi.fn<SweepStepType["run"]>().mockResolvedValue();
    outbox = createOutbox();
  });

  function createOutbox() {
    const created = createOutboxModule({
      db: database.db,
      logger: createLogger("silent"),
      job: { wake: (task, at) => Promise.resolve(void wakes.push({ task, at })) },
      clock: () => now,
    });
    created.register([
      {
        outbox: { "test.email": { run: email, onFailed }, "test.assembly": { run: assembly, isLong: true } },
        sweep: [
          { name: "broken", run: () => Promise.reject(new Error("boom")), nextDue: () => Promise.reject(new Error()) },
          {
            name: "lessons",
            run: sweepRun,
            nextDue: (from, until) =>
              Promise.resolve(dueTimes.filter((due) => due > from && due <= until).sort((a, b) => +a - +b)[0] ?? null),
          },
        ],
      },
    ]);
    return created;
  }

  const readRows = () => database.db.select().from(outboxTable);
  const addEmail = (options?: { runAt?: Date; uniqueKey?: string }) =>
    outbox.api.bindTo(database.db).add({ kind: "test.email", data: { userId: "ada" }, ...options });

  it("wakes the queue only after the commit, once per transaction, and not after a rollback", async () => {
    await database.db.transaction(async (tx) => {
      await outbox.api.bindTo(tx).add({ kind: "test.email", data: {} });
      await tx.transaction((nested) => outbox.api.bindTo(nested).add({ kind: "test.email", data: {} }));
      expect(wakes).toEqual([]);
    });
    expect(wakes).toEqual([{ task: "outbox", at: undefined }]);

    const rolledBack = database.db.transaction(async (tx) => {
      await outbox.api.bindTo(tx).add({ kind: "test.email", data: {} });
      throw new Error("rollback");
    });
    await expect(rolledBack).rejects.toThrow("rollback");

    expect(wakes).toHaveLength(1);
    expect(await readRows()).toHaveLength(2);
  });

  it("runs each job once when several workers compete, and clears its data", async () => {
    await Promise.all(Array.from({ length: 6 }, () => addEmail()));

    await Promise.all([outbox.jobs.outbox(), outbox.jobs.outbox(), outbox.jobs.outbox()]);

    const rows = await readRows();
    expect(email.mock.calls.map(([{ id }]) => id).sort()).toEqual(rows.map(({ id }) => id).sort());
    expect(email.mock.calls[0]?.[0].data).toEqual({ userId: "ada" });
    expect(rows.every(({ completedAt, data }) => completedAt && Object.keys(data as object).length === 0)).toBe(true);
  });

  it("adds a job with the same unique key once, even after it is completed", async () => {
    await addEmail({ uniqueKey: "lesson-1:12:00" });
    await outbox.jobs.outbox();
    await addEmail({ uniqueKey: "lesson-1:12:00" });
    await outbox.jobs.outbox();

    expect(email).toHaveBeenCalledOnce();
  });

  it("does not take a job before its time and wakes up for it", async () => {
    await addEmail({ runAt: after(10 * MINUTE) });
    expect(wakes).toEqual([{ task: "outbox", at: after(10 * MINUTE) }]);

    await outbox.jobs.outbox();
    expect(email).not.toHaveBeenCalled();

    now = after(10 * MINUTE);
    await outbox.jobs.outbox();
    expect(email).toHaveBeenCalledOnce();
  });

  it("leaves a wake-up for a distant job to the sweep that comes before it", async () => {
    await addEmail({ runAt: after(50 * MINUTE) });
    await outbox.jobs.sweep();
    expect(wakes).toEqual([]);

    now = after(30 * MINUTE);
    await outbox.jobs.sweep();
    expect(wakes).toEqual([{ task: "outbox", at: after(50 * MINUTE) }]);
  });

  it("repeats a failed job with growing pauses, then gives up, tells the module and keeps no personal data", async () => {
    email.mockRejectedValue(new EmailNotSentError(400, "invalid_parameter"));
    await addEmail();
    const pauses: number[] = [];

    for (let attempt = 1; attempt <= 8; attempt++) {
      wakes = [];
      await outbox.jobs.outbox();
      const [row] = await readRows();
      if (attempt < 8 && row) {
        expect(onFailed).not.toHaveBeenCalled();
        pauses.push((row.runAt.getTime() - now.getTime()) / 1000);
        now = row.runAt;
      }
    }

    expect(pauses).toEqual([30, 120, 480, 1920, 7680, 30720, 122880]);
    expect(email).toHaveBeenCalledTimes(8);
    expect(onFailed).toHaveBeenCalledExactlyOnceWith({ id: expect.any(String) as string, data: { userId: "ada" } });
    expect(await readRows()).toMatchObject([
      { failedAt: now, completedAt: null, data: {}, lastError: "EmailNotSentError 400 invalid_parameter" },
    ]);
  });

  it("tells the module about the failure again if it could not save it, but not forever", async () => {
    await addEmail();
    await database.db.update(outboxTable).set({ attempts: 7 });
    email.mockRejectedValue(new Error("boom"));
    onFailed.mockRejectedValue(new Error("database is down"));

    for (let run = 1; run <= 6; run++) {
      await outbox.jobs.outbox();
      now = after(run * 10 * MINUTE);
    }

    expect(email).toHaveBeenCalledOnce();
    expect(onFailed).toHaveBeenCalledTimes(4);
    expect(onFailed).toHaveBeenLastCalledWith(expect.objectContaining({ data: { userId: "ada" } }));
    expect(await readRows()).toMatchObject([{ failedAt: after(30 * MINUTE), data: {}, lastError: "Error" }]);
  });

  it("saves only the names of errors, because messages may quote a link or an address", async () => {
    email.mockRejectedValue(new Error("ada@example.com", { cause: new TypeError("https://uroko/reset?token=1") }));
    await addEmail();
    await outbox.jobs.outbox();

    expect(await readRows()).toMatchObject([{ lastError: "Error: TypeError" }]);
  });

  it("picks up the job of a process that died, wakes up for it, and ignores the late answer of the first one", async () => {
    let finishFirst = () => {};
    email.mockImplementationOnce(() => new Promise((resolve) => (finishFirst = resolve)));
    await addEmail();
    const firstRun = outbox.jobs.outbox();
    await vi.waitFor(() => expect(email).toHaveBeenCalledOnce());
    wakes = [];

    await outbox.jobs.outbox();
    expect(email).toHaveBeenCalledOnce();
    expect(wakes).toEqual([{ task: "outbox", at: after(6 * MINUTE) }]);

    now = after(6 * MINUTE);
    email.mockRejectedValueOnce(new Error("boom"));
    await outbox.jobs.outbox();
    expect(email).toHaveBeenCalledTimes(2);

    finishFirst();
    await firstRun;
    expect(await readRows()).toMatchObject([{ completedAt: null, attempts: 2, lastError: "Error" }]);
  });

  it("gives up on a job whose process dies in every attempt", async () => {
    await addEmail();
    await database.db.update(outboxTable).set({ attempts: 8, lockedUntil: START });

    await outbox.jobs.outbox();

    expect(email).not.toHaveBeenCalled();
    expect(onFailed).toHaveBeenCalledOnce();
    expect(await readRows()).toMatchObject([{ failedAt: START }]);
  });

  it("runs a long job in slices, one per run, and a slice is not a failed attempt", async () => {
    assembly.mockImplementation(() => Promise.resolve({ continueAt: now }));
    await outbox.api.bindTo(database.db).add({ kind: "test.assembly", data: {} });

    for (let slice = 1; slice <= 10; slice++) {
      wakes = [];
      await outbox.jobs.longOutbox();
      expect(assembly).toHaveBeenCalledTimes(slice);
      expect(wakes).toEqual([{ task: "longOutbox", at: undefined }]);
    }
    assembly.mockResolvedValue();
    await outbox.jobs.longOutbox();

    expect(await readRows()).toMatchObject([{ completedAt: START, failedAt: null }]);
  });

  it("sends an email while a long job is running", async () => {
    let finish = () => {};
    assembly.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    await outbox.api.bindTo(database.db).add({ kind: "test.assembly", data: {} });
    await addEmail();

    const longRun = outbox.jobs.longOutbox();
    await vi.waitFor(() => expect(assembly).toHaveBeenCalled());
    await outbox.jobs.outbox();
    expect(email).toHaveBeenCalledOnce();

    finish();
    await longRun;
  });

  it("refuses a job that no module handles", async () => {
    await expect(outbox.api.bindTo(database.db).add({ kind: "test.unknown", data: {} })).rejects.toThrow(
      "test.unknown",
    );
  });

  describe("sweep", () => {
    const reschedule = () => database.db.transaction((tx) => outbox.api.bindTo(tx).rescheduleSweep());

    it("wakes up once for two changes due in the same minute, after both are due", async () => {
      dueTimes = [after(5 * MINUTE + 10_000)];
      await reschedule();
      dueTimes.push(after(5 * MINUTE + 40_000));
      await reschedule();

      expect(wakes).toEqual([{ task: "sweep", at: after(6 * MINUTE) }]);
      expect(await readRows()).toHaveLength(1);
    });

    it("adds a wake-up only if the new one is earlier than the planned one", async () => {
      dueTimes = [after(20 * MINUTE)];
      await reschedule();
      dueTimes.push(after(25 * MINUTE));
      await reschedule();
      dueTimes.push(after(5 * MINUTE));
      await reschedule();

      expect(wakes.map(({ at }) => at)).toEqual([after(20 * MINUTE), after(5 * MINUTE)]);
    });

    it("plans the next due moment after a run, although one step fails", async () => {
      dueTimes = [after(5 * MINUTE), after(12 * MINUTE), after(45 * MINUTE)];
      await outbox.jobs.sweep();
      expect(sweepRun).toHaveBeenLastCalledWith(START);
      expect(wakes).toEqual([{ task: "sweep", at: after(5 * MINUTE) }]);

      now = after(5 * MINUTE);
      await outbox.jobs.sweep();
      expect(sweepRun).toHaveBeenLastCalledWith(now);
      expect(wakes.at(-1)).toEqual({ task: "sweep", at: after(12 * MINUTE) });
    });

    it("does not run every minute for something that stays due", async () => {
      dueTimes = [START];
      await outbox.jobs.sweep();
      await outbox.jobs.sweep();

      expect(wakes).toEqual([]);
    });

    it("still wakes up for something that became due during the commit", async () => {
      dueTimes = [after(-100)];
      await reschedule();

      expect(wakes).toEqual([{ task: "sweep", at: after(MINUTE) }]);
    });

    it("restores a planned wake-up that the process forgot", async () => {
      dueTimes = [after(10 * MINUTE)];
      await reschedule();
      wakes = [];

      await createOutbox().jobs.sweep();
      expect(wakes).toEqual([{ task: "sweep", at: after(10 * MINUTE) }]);
    });

    it("deletes finished jobs after 30 days and keeps the unfinished ones", async () => {
      await addEmail({ uniqueKey: "old" });
      await outbox.jobs.outbox();
      await addEmail({ uniqueKey: "waiting", runAt: after(100 * 24 * 60 * MINUTE) });

      now = after(31 * 24 * 60 * MINUTE);
      await outbox.jobs.sweep();

      expect(await database.db.select().from(outboxTable).where(eq(outboxTable.uniqueKey, "old"))).toEqual([]);
      expect(await readRows()).toMatchObject([{ uniqueKey: "waiting", completedAt: null }]);
    });
  });
});
