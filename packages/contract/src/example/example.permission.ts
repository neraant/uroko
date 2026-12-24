import { type ActorType, UserRole } from "#src/auth/auth.schema";

export const canEditExample = (actor: ActorType, example: { ownerId: string }): boolean =>
  actor.role === UserRole.Admin || actor.userId === example.ownerId;
