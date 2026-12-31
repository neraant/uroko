import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { fileContract } from "@workspace/contract/file/file.contract";
import type { CompleteUploadUseCase } from "#src/module/file/application/complete-upload.use-case";
import type { CreateUploadUseCase } from "#src/module/file/application/create-upload.use-case";
import type { GetFileUseCase } from "#src/module/file/application/get-file.use-case";
import type { GetUsedSpaceUseCase } from "#src/module/file/application/get-used-space.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

const os = implement(fileContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

type FileRouterDepsType = {
  createUpload: CreateUploadUseCase;
  completeUpload: CompleteUploadUseCase;
  getFile: GetFileUseCase;
  getUsedSpace: GetUsedSpaceUseCase;
};

export function createFileRouter({ createUpload, completeUpload, getFile, getUsedSpace }: FileRouterDepsType) {
  return os.router({
    createUpload: os.createUpload.handler(({ input, context }) => createUpload.execute(context.scope, input)),
    completeUpload: os.completeUpload.handler(({ input, context }) => completeUpload.execute(context.scope, input)),
    get: os.get.handler(({ input, context }) => getFile.execute(context.scope, input)),
    usedSpace: os.usedSpace
      .use(requireWorkspaceRole(UserRole.Tutor))
      .handler(({ context }) => getUsedSpace.execute(context.scope)),
  });
}
