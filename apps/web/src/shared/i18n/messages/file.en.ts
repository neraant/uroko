import { FileErrorCode, type FileErrorCodeType } from "@workspace/contract/file/file.error-code";

export const fileEn = {
  upload: {
    title: "Choose files or drop them here",
    hint: "Images, PDFs, documents, audio, video and archives, up to 50 MB each",
    list: "Files",
    progress: "Uploading {name}",
    ready: "Uploaded",
    retry: "Try again",
    remove: "Remove {name}",
  },
  devUpload: {
    title: "Local uploads",
    description: "Try the uploader. A file that is not attached to anything is deleted after a day.",
  },
  errors: {
    [FileErrorCode.NotFound]: "This file no longer exists, or you don’t have access to it.",
    [FileErrorCode.Empty]: "This file is empty. Choose another one.",
    [FileErrorCode.TooLarge]: "This file is too large. Files can be up to 50 MB.",
    [FileErrorCode.TypeNotSupported]:
      "This type of file is not supported. Use an image, a PDF, a document, audio, video or a ZIP archive.",
    [FileErrorCode.UploadFailed]: "The file didn’t upload completely. Try again.",
  } satisfies Record<FileErrorCodeType, string>,
} as const;
