import type { FileDtoType } from "@workspace/contract/file/file.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";

export const FileTarget = {
  Message: "message",
  Lesson: "lesson",
  Homework: "homework",
  Work: "work",
  Version: "version",
  Review: "review",
  Board: "board",
  Profile: "profile",
} as const;
export type FileTargetNameType = (typeof FileTarget)[keyof typeof FileTarget];

export type FileTargetType = { type: FileTargetNameType; id: string };

export type ReplaceFilesInputType = { target: FileTargetType; spaceOwnerId: string; fileIds: string[] };

/** Call it on the transaction that has locked the target. The caller checks the right to change the target. */
export type FilePortType = {
  replaceFiles: (scope: ScopeType, input: ReplaceFilesInputType) => Promise<void>;
  copyFiles: (from: FileTargetType, to: FileTargetType) => Promise<void>;
  listFiles: (type: FileTargetNameType, ids: string[]) => Promise<Map<string, FileDtoType[]>>;
};
