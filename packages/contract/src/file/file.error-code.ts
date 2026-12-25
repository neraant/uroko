export const FileErrorCode = {
  NotFound: "FILE_NOT_FOUND",
  Empty: "FILE_EMPTY",
  TooLarge: "FILE_TOO_LARGE",
  TypeNotSupported: "FILE_TYPE_NOT_SUPPORTED",
  UploadFailed: "FILE_UPLOAD_FAILED",
} as const;
export type FileErrorCodeType = (typeof FileErrorCode)[keyof typeof FileErrorCode];
