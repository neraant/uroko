import { createHash, createHmac } from "node:crypto";
import { DELETION_PATH, DELETION_TOKEN_PARAM } from "@workspace/contract/profile/account-deletion.schema";
import type { DeletionLinkType } from "#src/module/profile/application/port/account-deletion.port";

export function createDeletionLink({ secret, baseUrl }: { secret: string; baseUrl: string }): DeletionLinkType {
  const createToken = (requestId: string) =>
    createHmac("sha256", secret).update(`account-deletion:${requestId}`).digest("base64url");
  const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

  return {
    getUrl: (requestId) => {
      const url = new URL(DELETION_PATH, baseUrl);
      url.searchParams.set(DELETION_TOKEN_PARAM, createToken(requestId));
      return url.toString();
    },
    hashToken,
    hashTokenOf: (requestId) => hashToken(createToken(requestId)),
  };
}
