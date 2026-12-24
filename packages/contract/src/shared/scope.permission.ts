import type { ScopeType } from "#src/shared/scope.schema";

export const isOwnWorkspace = ({ actor, workspace }: ScopeType): boolean => actor.userId === workspace.userId;
