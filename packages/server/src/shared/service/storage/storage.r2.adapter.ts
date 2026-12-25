import type { ReadableStream } from "node:stream/web";
import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
  NoSuchUpload,
  NotFound,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { toContentDisposition } from "#src/shared/service/storage/storage.disposition";
import type { StoragePortType } from "#src/shared/service/storage/storage.port";

const DELETE_BATCH_SIZE = 50;

type R2ConfigType = { endpoint: string; accessKeyId: string; secretAccessKey: string; bucket: string };

export function createR2Storage({ endpoint, accessKeyId, secretAccessKey, bucket }: R2ConfigType): StoragePortType {
  const client = new S3Client({
    region: "auto",
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
    // By default the SDK signs the checksum of an empty body into upload links, and R2 then refuses the real file.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    requestHandler: { connectionTimeout: 5_000, socketTimeout: 60_000 },
  });

  return {
    createUploadRequest: async ({ key, contentType, size, expiresInSeconds }) => ({
      method: "PUT",
      url: await getSignedUrl(
        client,
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          ContentType: contentType,
          ContentLength: size,
          IfNoneMatch: "*",
        }),
        {
          expiresIn: expiresInSeconds,
          // The presigner leaves the content type out of the signature unless it is listed here.
          signableHeaders: new Set(["host", "content-type", "content-length", "if-none-match"]),
        },
      ),
      headers: { "content-type": contentType, "if-none-match": "*" },
    }),
    createDownloadUrl: ({ key, expiresInSeconds, ...file }) =>
      getSignedUrl(
        client,
        new GetObjectCommand({ Bucket: bucket, Key: key, ResponseContentDisposition: toContentDisposition(file) }),
        { expiresIn: expiresInSeconds },
      ),

    put: async ({ key, contentType, body }) => {
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType, Body: body }));
    },

    head: async (key) => {
      try {
        const object = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return {
          size: object.ContentLength ?? 0,
          contentType: object.ContentType ?? "application/octet-stream",
        };
      } catch (error) {
        if (error instanceof NotFound) {
          return null;
        }
        throw error;
      }
    },

    read: async (key) => {
      try {
        const { Body: body } = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        return (body?.transformToWebStream() ?? null) as ReadableStream<Uint8Array> | null;
      } catch (error) {
        if (error instanceof NoSuchKey) {
          return null;
        }
        throw error;
      }
    },

    // The SDK always sends a CRC32 checksum with DeleteObjects, and R2 was reported to refuse it:
    // https://github.com/aws/aws-sdk-js-v3/issues/6819
    delete: async (keys) => {
      for (let start = 0; start < keys.length; start += DELETE_BATCH_SIZE) {
        await Promise.all(
          keys
            .slice(start, start + DELETE_BATCH_SIZE)
            .map((key) => client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))),
        );
      }
    },

    createMultipartUpload: async ({ key, contentType }) => {
      const { UploadId: uploadId } = await client.send(
        new CreateMultipartUploadCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
      );
      if (!uploadId) {
        throw new Error("The storage returned no ID for the multipart upload");
      }
      return uploadId;
    },

    uploadPart: async ({ key, uploadId, partNumber, body }) => {
      const { ETag: etag } = await client.send(
        new UploadPartCommand({ Bucket: bucket, Key: key, UploadId: uploadId, PartNumber: partNumber, Body: body }),
      );
      if (!etag) {
        throw new Error(`The storage returned no etag for part ${partNumber}`);
      }
      return { partNumber, etag };
    },

    completeMultipartUpload: async ({ key, uploadId, parts }) => {
      await client.send(
        new CompleteMultipartUploadCommand({
          Bucket: bucket,
          Key: key,
          UploadId: uploadId,
          MultipartUpload: { Parts: parts.map(({ partNumber, etag }) => ({ PartNumber: partNumber, ETag: etag })) },
        }),
      );
    },

    abortMultipartUpload: async ({ key, uploadId }) => {
      try {
        await client.send(new AbortMultipartUploadCommand({ Bucket: bucket, Key: key, UploadId: uploadId }));
      } catch (error) {
        if (!(error instanceof NoSuchUpload)) {
          throw error;
        }
      }
    },
  };
}
