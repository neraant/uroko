import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createLogger } from "#src/shared/log/app.logger";
import { createInngestJob } from "#src/shared/service/job/job.inngest.adapter";

const URL_BASE = "https://uroko.example.com";
const SIGNING_KEY = `signkey-prod-${"ab".repeat(32)}`;

describe("Inngest job", () => {
  const outbox = vi.fn<() => Promise<void>>();
  const longOutbox = vi.fn<() => Promise<void>>();
  const sweep = vi.fn<() => Promise<void>>();
  let job: ReturnType<typeof createInngestJob>;

  beforeEach(() => {
    for (const handler of [outbox, longOutbox, sweep]) {
      handler.mockReset().mockResolvedValue();
    }
    job = createInngestJob({
      eventKey: "event-key",
      signingKey: SIGNING_KEY,
      baseUrl: URL_BASE,
      logger: createLogger("silent"),
    });
    job.start({ outbox, longOutbox, sweep });
  });

  // Inngest signs the body with its keys in alphabetical order.
  const event = { data: {}, name: "uroko/outbox.due" };
  const body = JSON.stringify({
    ctx: {
      attempt: 0,
      disable_immediate_execution: true,
      run_id: "run",
      stack: { current: 0, stack: [] },
      use_api: false,
    },
    event,
    events: [event],
    steps: {},
    version: 2,
  });

  function sign(content: string, key = SIGNING_KEY): string {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const secret = key.replace(/^signkey-\w+-/, "");
    return `t=${timestamp}&s=${createHmac("sha256", secret).update(content).update(timestamp).digest("hex")}`;
  }

  const call = (content: string, signature?: string) =>
    job.handleRequest(
      new Request(`${URL_BASE}/api/inngest?fnId=uroko-outbox&stepId=step`, {
        method: "POST",
        headers: {
          host: "uroko.example.com",
          "content-type": "application/json",
          ...(signature && { "x-inngest-signature": signature }),
        },
        body: content,
      }),
    );

  it("runs the task of a signed request", async () => {
    const response = await call(body, sign(body));

    expect(response.status).toBe(200);
    expect(outbox).toHaveBeenCalledOnce();
    expect(sweep).not.toHaveBeenCalled();
  });

  it("refuses a missing signature, a foreign key and a changed body, even with INNGEST_DEV set", async () => {
    vi.stubEnv("INNGEST_DEV", "1");
    const foreignKey = `signkey-prod-${"cd".repeat(32)}`;

    for (const signature of [undefined, sign(body, foreignKey), sign(`${body} `)]) {
      expect((await call(body, signature)).status).toBeGreaterThanOrEqual(400);
    }
    vi.unstubAllEnvs();
    expect(outbox).not.toHaveBeenCalled();
  });

  it("reports a failure of the task without its details, so Inngest repeats it", async () => {
    outbox.mockRejectedValue(new Error("params: ada@example.com", { cause: new Error("db.example.com") }));

    const response = await call(body, sign(body));

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(await response.text()).not.toContain("example.com");
  });

  it("does not let a stranger register the app again with another address", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({}));

    const response = await job.handleRequest(
      new Request(`${URL_BASE}/api/inngest?probe=trust`, { method: "PUT", headers: { host: "uroko.example.com" } }),
    );

    expect(response.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("gives a distant wake-up an ID against duplicates, but not a close one: a run that came early repeats it", async () => {
    const sent: { id?: string; ts?: number }[] = [];
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation((_, init) => {
      sent.push(...(JSON.parse(init?.body as string) as typeof sent));
      return Promise.resolve(Response.json({ ids: ["1"], status: 200 }));
    });
    const distant = new Date(Date.now() + 10 * 60_000);

    await job.wake("sweep", distant);
    await job.wake("sweep", distant);
    await job.wake("sweep", new Date(Date.now() + 500));
    fetchSpy.mockRestore();

    expect(sent.map(({ id }) => id)).toEqual([sent[0]?.id, sent[0]?.id, undefined]);
    expect(sent[0]?.id).toBeDefined();
  });
});
