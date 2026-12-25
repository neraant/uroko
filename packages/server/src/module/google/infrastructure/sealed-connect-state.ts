import { z } from "zod";
import type { ConnectStateType } from "#src/module/google/application/port/google.port";
import type { SecretBoxType } from "#src/module/google/infrastructure/secret-box";

const CONTEXT = "connect-state";
const LIFETIME_MS = 10 * 60_000;

const stateSchema = z.object({ userId: z.string(), expiresAt: z.number() });

export const createConnectState = (box: SecretBoxType, clock: () => Date = () => new Date()): ConnectStateType => ({
  create: (userId) => box.seal(JSON.stringify({ userId, expiresAt: clock().getTime() + LIFETIME_MS }), CONTEXT),

  readUserId: (state) => {
    const content = box.open(state, CONTEXT);
    if (content === null) {
      return null;
    }
    const { userId, expiresAt } = stateSchema.parse(JSON.parse(content));
    return expiresAt > clock().getTime() ? userId : null;
  },
});
