import type { UserRoleType } from "@workspace/contract/auth/auth.schema";
import type { DeletionLossesType } from "@workspace/contract/profile/account-deletion.schema";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type DeletionRequestType = { id: string; tokenHash: string; userId: string; expiresAt: Date };

export type AccountRepositoryType = {
  /** Locks all admins when the user is one, so two of them cannot leave at the same time. */
  lock(userId: string, role: UserRoleType): Promise<void>;
  isLastAdmin(userId: string): Promise<boolean>;
  countOpenRequests(userId: string, now: Date): Promise<number>;
  saveRequest(request: DeletionRequestType): Promise<void>;
  findRequest(id: string): Promise<DeletionRequestType | null>;
  hasOpenRequest(request: { tokenHash: string; userId: string }, now: Date): Promise<boolean>;
  delete(userId: string): Promise<void>;
};

export type DeletionLinkType = {
  getUrl(requestId: string): string;
  hashToken(token: string): string;
  hashTokenOf(requestId: string): string;
};

export type CountLossesType = (userId: string) => Promise<DeletionLossesType>;

type AccountDeletionContextType = {
  accounts: AccountRepositoryType;
  outbox: OutboxPortType;
  prepareModules: (userId: string) => Promise<void>;
  announceLater: (userId: string) => Promise<void>;
};

export type AccountDeletionTransactionType = (
  work: (context: AccountDeletionContextType) => Promise<void>,
) => Promise<void>;
