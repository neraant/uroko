"use client";

import { FileUploader } from "@/shared/file/file-uploader";
import { useFileUploads } from "@/shared/file/use-file-uploads";

export function DevUpload() {
  return <FileUploader {...useFileUploads()} />;
}
