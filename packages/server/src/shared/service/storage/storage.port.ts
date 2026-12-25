import type { ReadableStream } from "node:stream/web";

/** R2 accepts a multipart upload only if all parts but the last are equal and at least this big. */
export const MIN_PART_SIZE = 5 * 1024 * 1024;

export type StoredObjectType = { size: number; contentType: string };

export type UploadedPartType = { partNumber: number; etag: string };

type MultipartUploadType = { key: string; uploadId: string };

export type StoragePortType = {
  createUploadRequest: (upload: {
    key: string;
    contentType: string;
    size: number;
    expiresInSeconds: number;
  }) => Promise<{
    method: "PUT";
    url: string;
    headers: Record<string, string>;
  }>;
  createDownloadUrl: (download: {
    key: string;
    fileName: string;
    disposition: "inline" | "attachment";
    expiresInSeconds: number;
  }) => Promise<string>;

  put: (object: { key: string; contentType: string; body: Uint8Array }) => Promise<void>;
  head: (key: string) => Promise<StoredObjectType | null>;
  read: (key: string) => Promise<ReadableStream<Uint8Array> | null>;
  delete: (keys: string[]) => Promise<void>;

  createMultipartUpload: (object: { key: string; contentType: string }) => Promise<string>;
  /** Part numbers start at 1. Sending the same number again replaces the part. */
  uploadPart: (part: MultipartUploadType & { partNumber: number; body: Uint8Array }) => Promise<UploadedPartType>;
  completeMultipartUpload: (upload: MultipartUploadType & { parts: UploadedPartType[] }) => Promise<void>;
  abortMultipartUpload: (upload: MultipartUploadType) => Promise<void>;
};
