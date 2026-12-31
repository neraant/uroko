import { randomUUID } from "node:crypto";
import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import type { CreateUploadInputType, UploadDtoType } from "@workspace/contract/file/file.schema";
import { findFileProblem, getFileType } from "@workspace/contract/file/file.type";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { FileRepositoryType } from "#src/module/file/application/port/file.port";
import { FileErrors } from "#src/module/file/domain/file.error";
import type { StoragePortType } from "#src/shared/service/storage/storage.port";

export const UPLOAD_LINK_SECONDS = 15 * 60;

export class CreateUploadUseCase {
  constructor(
    private readonly files: FileRepositoryType,
    private readonly storage: Pick<StoragePortType, "createUploadRequest">,
  ) {}

  async execute({ actor, workspace }: ScopeType, { name, size }: CreateUploadInputType): Promise<UploadDtoType> {
    const problem = findFileProblem({ name, size });
    const type = getFileType(name);
    if (problem || !type) {
      throw FileErrors.notAccepted(problem ?? FileErrorCode.TypeNotSupported);
    }

    const id = randomUUID();
    const { contentType } = type;
    const storageKey = `file/${id}`;
    await this.files.insert({
      id,
      ownerId: workspace.userId,
      uploadedBy: actor.userId,
      storageKey,
      name,
      contentType,
      size,
      status: "uploading",
    });
    const request = await this.storage.createUploadRequest({
      key: storageKey,
      contentType,
      size,
      expiresInSeconds: UPLOAD_LINK_SECONDS,
    });
    return { id, request };
  }
}
