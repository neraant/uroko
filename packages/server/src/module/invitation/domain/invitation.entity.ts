import { randomUUID } from "node:crypto";
import { InvitationErrors } from "#src/module/invitation/domain/invitation.error";

const DAY_MS = 24 * 60 * 60 * 1000;
const LIFETIME_MS = 7 * DAY_MS;

export const EMAIL_LIMIT = { perStudent: 5, perTutor: 100, periodMs: DAY_MS };

export type InvitationType = {
  id: string;
  studentId: string;
  email: string | null;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  acceptedAt: Date | null;
  createdAt: Date;
};

type NewInvitationType = {
  studentId: string;
  email: string | null;
  hashToken: (invitationId: string) => string;
  now: Date;
};

export function createInvitation({ studentId, email, hashToken, now }: NewInvitationType): InvitationType {
  const id = randomUUID();
  return {
    id,
    studentId,
    email,
    tokenHash: hashToken(id),
    expiresAt: new Date(now.getTime() + LIFETIME_MS),
    revokedAt: null,
    acceptedAt: null,
    createdAt: now,
  };
}

export function isInvitationOpen({ revokedAt, acceptedAt, expiresAt }: InvitationType, now: Date): boolean {
  return !revokedAt && !acceptedAt && now < expiresAt;
}

export function assertInvitationOpen(invitation: InvitationType, now: Date): void {
  if (isInvitationOpen(invitation, now)) {
    return;
  }
  throw invitation.revokedAt || invitation.acceptedAt ? InvitationErrors.closed() : InvitationErrors.expired();
}
