import { createHash, createHmac } from "node:crypto";
import type { InvitationLinkType } from "#src/module/invitation/application/port/invitation.port";

const PATH_PREFIX = "/invite/";

export function createInvitationLink({ secret, baseUrl }: { secret: string; baseUrl: string }): InvitationLinkType {
  const createToken = (invitationId: string) =>
    createHmac("sha256", secret).update(`invitation:${invitationId}`).digest("base64url");
  const getPath = (token: string) => `${PATH_PREFIX}${encodeURIComponent(token)}`;
  const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

  return {
    getPath,
    readToken: (path) => {
      const { pathname } = new URL(path, baseUrl);
      return pathname.startsWith(PATH_PREFIX) ? pathname.slice(PATH_PREFIX.length) : null;
    },
    getUrl: (invitationId) => new URL(getPath(createToken(invitationId)), baseUrl).toString(),
    hashToken,
    hashTokenOf: (invitationId) => hashToken(createToken(invitationId)),
  };
}
