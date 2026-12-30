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
    attached: "Attached files",
    max: "You can attach at most {max, number} files.",
    unfinished: "Some files didn’t upload. Try them again or remove them.",
  },
  viewer: {
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    download: "Download",
    page: "Page {number, number}",
    pageFailed: "We couldn’t show this page.",
    failed: "We couldn’t open this file",
    failedDescription:
      "Check your internet and try again. If it doesn’t help, the file may be damaged, protected with a password or in a format your browser doesn’t support. Download it to open it in another app.",
    tryAgain: "Try again",
  },
  usedSpace: {
    total: "Space used",
    files: "Files",
    filesHint: "Everything from chats, lessons, homework and whiteboards, including what your students send.",
    recordings: "Recordings",
    recordingsHint: "Recordings of calls. Each one is kept for 90 days.",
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
