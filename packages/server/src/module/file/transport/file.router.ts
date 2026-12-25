import { implement } from "@orpc/server";
import { fileContract } from "@workspace/contract/file/file.contract";
import type { CompleteUploadUseCase } from "#src/module/file/application/complete-upload.use-case";
import type { CreateUploadUseCase } from "#src/module/file/application/create-upload.use-case";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(fileContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

type FileRouterDepsType = { createUpload: CreateUploadUseCase; completeUpload: CompleteUploadUseCase };

export function createFileRouter({ createUpload, completeUpload }: FileRouterDepsType) {
  return os.router({
    createUpload: os.createUpload.handler(({ input, context }) => createUpload.execute(context.scope, input)),
    completeUpload: os.completeUpload.handler(({ input, context }) => completeUpload.execute(context.scope, input)),
  });
}
