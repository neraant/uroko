import type { FileDtoType } from "@workspace/contract/file/file.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { FileType } from "#src/module/file/domain/file.entity";
import type { FileTargetNameType, FileTargetType } from "#src/shared/file/file.port";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";

export type FileRepositoryType = {
  insert(file: FileType): Promise<void>;
  findById(id: string): Promise<FileType | null>;
  markReadyIfExists(id: string): Promise<boolean>;

  lockByIds(ids: string[]): Promise<FileType[]>;
  listTargets(fileId: string): Promise<FileTargetType[]>;
  listByTargets(type: FileTargetNameType, ids: string[]): Promise<{ targetId: string; file: FileDtoType }[]>;
  setOwner(ids: string[], ownerId: string): Promise<void>;
  unlink(target: FileTargetType): Promise<void>;
  link(target: FileTargetType, fileIds: string[]): Promise<void>;

  deleteAbandoned(createdBefore: Date, limit: number): Promise<{ storageKeys: string[] }>;
};

export type FileAccessPortType = {
  canOpenAny(scope: ScopeType, targets: FileTargetType[]): Promise<boolean>;
};

export type FileTransactionType = <T>(
  work: (repos: { files: FileRepositoryType; access: FileAccessPortType; outbox: OutboxPortType }) => Promise<T>,
) => Promise<T>;
