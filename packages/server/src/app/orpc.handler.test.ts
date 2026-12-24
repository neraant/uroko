import { os } from "@orpc/server";
import { expect, it } from "vitest";
import { type AppRouterType, createOrpcHandlers } from "#src/app/orpc.handler";
import { createLogger } from "#src/shared/log/app.logger";

const BASE_URL = "http://localhost:3000";

it("runs an RPC mutation for POST only", async () => {
  let runs = 0;
  const router = { increment: os.handler(() => ++runs) };
  const { handleRpc } = createOrpcHandlers({
    router: router as unknown as AppRouterType,
    logger: createLogger("silent"),
    openScope: () => Promise.reject(new Error("not used")),
    apiDocs: false,
    trustedOrigins: [BASE_URL],
  });
  const send = (method: string) => handleRpc(new Request(`${BASE_URL}/api/rpc/increment`, { method }));

  for (const method of ["HEAD", "GET", "PUT", "PATCH", "DELETE"]) {
    expect((await send(method)).status).toBe(405);
  }
  expect(runs).toBe(0);

  expect((await send("POST")).status).toBe(200);
  expect(runs).toBe(1);
});
