import { createHash, randomUUID } from "node:crypto";
import { appendFile, mkdir, open, readFile, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { z } from "zod";
import { isMissingFile, readDevJson, toFileName, writeDevFile } from "#src/shared/service/dev.file";
import { MIN_PART_SIZE, type StoragePortType } from "#src/shared/service/storage/storage.port";

const objectSchema = z.object({ size: z.number(), contentType: z.string() });
const uploadSchema = z.object({ key: z.string(), contentType: z.string() });

const toEtag = (body: Uint8Array): string => createHash("md5").update(body).digest("hex");

export function createDevStorage({ dataDir, baseUrl }: { dataDir: string; baseUrl: string }): StoragePortType {
  const objectsDir = join(dataDir, "files", "objects");
  const uploadsDir = join(dataDir, "files", "uploads");

  const bodyPath = (key: string) => join(objectsDir, toFileName(key, "bin"));
  const infoPath = (key: string) => join(objectsDir, toFileName(key, "json"));
  const uploadDir = (uploadId: string) => join(uploadsDir, toFileName(uploadId, "upload"));
  const partPath = (uploadId: string, partNumber: number) => join(uploadDir(uploadId), `${partNumber}.part`);

  function createUrl(key: string, expiresInSeconds: number, params: Record<string, string>): string {
    const url = new URL(`/api/dev-storage/${encodeURIComponent(key)}`, baseUrl);
    const expiresAt = String(Date.now() + expiresInSeconds * 1000);
    url.search = new URLSearchParams({ ...params, expiresAt }).toString();
    return url.toString();
  }

  async function readUpload(key: string, uploadId: string) {
    const upload = uploadSchema.nullable().parse(await readDevJson(join(uploadDir(uploadId), "upload.json")));
    if (upload?.key !== key) {
      throw new Error("NoSuchUpload: the multipart upload does not exist");
    }
    return upload;
  }

  return {
    createUploadRequest: ({ key, contentType, expiresInSeconds }) =>
      Promise.resolve({
        method: "PUT",
        url: createUrl(key, expiresInSeconds, { contentType }),
        headers: { "content-type": contentType },
      }),
    createDownloadUrl: ({ key, fileName, disposition, expiresInSeconds }) =>
      Promise.resolve(createUrl(key, expiresInSeconds, { fileName, disposition })),

    put: async ({ key, contentType, body }) => {
      await writeDevFile(bodyPath(key), body);
      await writeDevFile(infoPath(key), JSON.stringify({ size: body.byteLength, contentType }));
    },

    head: async (key) => objectSchema.nullable().parse(await readDevJson(infoPath(key))),

    read: async (key) => {
      try {
        const file = await open(bodyPath(key));
        return Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>;
      } catch (error) {
        if (isMissingFile(error)) {
          return null;
        }
        throw error;
      }
    },

    delete: async (keys) => {
      await Promise.all(keys.flatMap((key) => [infoPath(key), bodyPath(key)]).map((path) => rm(path, { force: true })));
    },

    createMultipartUpload: async ({ key, contentType }) => {
      const uploadId = randomUUID();
      await writeDevFile(join(uploadDir(uploadId), "upload.json"), JSON.stringify({ key, contentType }));
      return uploadId;
    },

    uploadPart: async ({ key, uploadId, partNumber, body }) => {
      await readUpload(key, uploadId);
      await writeDevFile(partPath(uploadId, partNumber), body);
      return { partNumber, etag: toEtag(body) };
    },

    completeMultipartUpload: async ({ key, uploadId, parts }) => {
      const { contentType } = await readUpload(key, uploadId);
      const numbers = parts.map((part) => part.partNumber);
      const isAscending = numbers.every((number, index) => index === 0 || number > (numbers[index - 1] ?? 0));
      if (numbers.length === 0 || !isAscending) {
        throw new Error("InvalidPartOrder: parts must be listed in ascending order");
      }

      const sizes = await Promise.all(
        parts.map(async ({ partNumber }) => (await stat(partPath(uploadId, partNumber))).size),
      );
      const [firstSize = 0] = sizes;
      const lastSize = sizes.at(-1) ?? 0;
      const isUneven = sizes.slice(0, -1).some((size) => size !== firstSize || size < MIN_PART_SIZE);
      if (isUneven || lastSize > firstSize) {
        throw new Error("InvalidPart: all parts but the last must be equal and at least 5 MiB");
      }

      const assembledPath = join(uploadDir(uploadId), "assembled");
      await rm(assembledPath, { force: true });
      for (const { partNumber, etag } of parts) {
        const body = await readFile(partPath(uploadId, partNumber));
        if (toEtag(body) !== etag) {
          throw new Error(`InvalidPart: part ${partNumber} has another etag`);
        }
        await appendFile(assembledPath, body);
      }

      await mkdir(objectsDir, { recursive: true });
      await rename(assembledPath, bodyPath(key));
      const size = sizes.reduce((total, partSize) => total + partSize, 0);
      await writeDevFile(infoPath(key), JSON.stringify({ size, contentType }));
      await rm(uploadDir(uploadId), { recursive: true });
    },

    abortMultipartUpload: async ({ uploadId }) => {
      await rm(uploadDir(uploadId), { recursive: true, force: true });
    },
  };
}
