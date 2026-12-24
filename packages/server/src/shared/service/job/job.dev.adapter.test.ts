import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLogger } from "#src/shared/log/app.logger";
import { createDevJob } from "#src/shared/service/job/job.dev.adapter";
import { JobTask } from "#src/shared/service/job/job.port";

describe("dev job", () => {
  const outbox = vi.fn<() => Promise<void>>();
  const longOutbox = vi.fn<() => Promise<void>>();
  const sweep = vi.fn<() => Promise<void>>();
  let job: ReturnType<typeof createDevJob>;
  let stop: () => void;

  beforeEach(async () => {
    vi.useFakeTimers();
    outbox.mockReset().mockResolvedValue();
    longOutbox.mockReset().mockResolvedValue();
    sweep.mockReset().mockResolvedValue();
    job = createDevJob(createLogger("silent"));
    ({ stop } = job.start({ outbox, longOutbox, sweep }));
    await vi.advanceTimersByTimeAsync(0);
    sweep.mockClear();
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it("wakes a task at the given time", async () => {
    await job.wake(JobTask.Sweep, new Date(Date.now() + 60_000));

    await vi.advanceTimersByTimeAsync(59_999);
    expect(sweep).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(sweep).toHaveBeenCalledOnce();
  });

  it("runs a task again if it was woken during a run", async () => {
    let finish = () => {};
    sweep.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    await job.wake(JobTask.Sweep);
    await vi.advanceTimersByTimeAsync(0);

    await job.wake(JobTask.Sweep);
    await vi.advanceTimersByTimeAsync(0);
    expect(sweep).toHaveBeenCalledOnce();

    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(sweep).toHaveBeenCalledTimes(2);
  });

  it("runs the outbox while a long task is busy", async () => {
    longOutbox.mockImplementation(() => new Promise(() => {}));
    await job.wake(JobTask.LongOutbox);
    await vi.advanceTimersByTimeAsync(0);
    outbox.mockClear();

    await job.wake(JobTask.Outbox);
    await vi.advanceTimersByTimeAsync(0);
    expect(outbox).toHaveBeenCalledOnce();
  });

  it("keeps a wake-up that arrives during a failing run", async () => {
    let fail = () => {};
    sweep.mockImplementationOnce(() => new Promise((_, reject) => (fail = () => reject(new Error("boom")))));
    await job.wake(JobTask.Sweep);
    await vi.advanceTimersByTimeAsync(0);
    await job.wake(JobTask.Sweep);
    await vi.advanceTimersByTimeAsync(0);

    fail();
    await vi.advanceTimersByTimeAsync(0);
    expect(sweep).toHaveBeenCalledTimes(2);
  });
});
