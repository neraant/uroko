import type { ScopeType } from "#src/shared/scope.schema";

export const canEditExample = ({ workspace }: ScopeType, example: { ownerId: string }): boolean =>
  workspace.userId === example.ownerId;
