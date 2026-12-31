import type { InvitationType } from "#src/module/invitation/domain/invitation.entity";
import type { AppEventType } from "#src/shared/event/app.event";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type InvitationLinkType = {
  getPath: (token: string) => string;
  readToken: (path: string) => string | null;
  getUrl: (invitationId: string) => string;
  hashToken: (token: string) => string;
  hashTokenOf: (invitationId: string) => string;
};

export type InvitationRepositoryType = {
  insert(invitation: InvitationType): Promise<void>;
  findById(id: string): Promise<InvitationType | null>;
  findByTokenHash(tokenHash: string): Promise<InvitationType | null>;
  findLatest(studentId: string): Promise<InvitationType | null>;
  existsForTutor(tutorId: string): Promise<boolean>;
  countEmailsSince(since: Date, sender: { tutorId: string; studentId?: string }): Promise<number>;
  revokeOpen(studentId: string, now: Date): Promise<void>;
  markAccepted(id: string, now: Date): Promise<void>;
};

export type StudentCardType = {
  id: string;
  tutorId: string;
  email: string | null;
  userId: string | null;
  disconnectedAt: Date | null;
};

export type StudentPortType = {
  findCard(id: string): Promise<StudentCardType | null>;
  findCardForUpdate(id: string): Promise<StudentCardType | null>;
  connect(card: StudentCardType, userId: string): Promise<"connected" | "hasAnotherCard">;
  disconnect(id: string, now: Date): Promise<void>;
};

export type UserPortType = {
  findUser(userId: string): Promise<{ name: string; email: string } | null>;
};

type StudentAccountType = { name: string; email: string; password: string; returnPath: string };

export type StudentSignUpPortType = {
  signUpStudent(account: StudentAccountType, tutorId: string, headers: Headers): Promise<{ isAllowed: boolean }>;
};

export type InvitationContextType = {
  invitations: InvitationRepositoryType;
  students: StudentPortType;
  outbox: OutboxPortType;
  publish: (event: AppEventType<"student.connected" | "student.disconnected">) => Promise<void>;
};

export type InvitationTransactionType = <TResult>(
  work: (context: InvitationContextType) => Promise<TResult>,
) => Promise<TResult>;
