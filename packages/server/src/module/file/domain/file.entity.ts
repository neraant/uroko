import type { ScopeType } from "@workspace/contract/shared/scope.schema";

export type FileType = {
  id: string;
  ownerId: string;
  uploadedBy: string | null;
  storageKey: string;
  name: string;
  contentType: string;
  size: number;
  status: "uploading" | "ready";
};

/** For a file without links. One that a student had sent stays in the tutor's space, so it is not theirs any more. */
export const isOwnUnsent = ({ actor, workspace }: ScopeType, file: FileType): boolean =>
  file.uploadedBy === actor.userId && file.ownerId === workspace.userId;
