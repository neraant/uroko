import { FileErrorCode, type FileErrorCodeType } from "@workspace/contract/file/file.error-code";
import { ConflictError, NotFoundError, ValidationError } from "#src/shared/error/app.error";

export const FileErrors = {
  notFound: () => new NotFoundError(FileErrorCode.NotFound, "File not found"),
  notAccepted: (code: FileErrorCodeType) => new ValidationError(code, "The file is not accepted"),
  uploadFailed: () => new ConflictError(FileErrorCode.UploadFailed, "The file did not reach the storage"),
};
