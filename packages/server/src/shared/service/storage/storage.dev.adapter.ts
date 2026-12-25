import { createHash, randomUUID } from "node:crypto";
import { appendFile, mkdir, open, readFile, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { z } from "zod";
import { isMissingFile, readDevJson, toFileName, writeDevFile } from "#src/shared/service/dev.file";
import { createDevLinks } from "#src/shared/service/storage/storage.dev.link";
import { toContentDisposition } from "#src/shared/service/storage/storage.disposition";
import { MIN_PART_SIZE, type StoragePortType } from "#src/shared/service/storage/storage.port";

const objectSchema = z.object({ size: z.number(), contentType: z.string() });
const uploadSchema = z.object({ key: z.string(), contentType: z.string() });
const uploadParamsSchema = z.object({ contentType: z.string(), size: z.coerce.number() });
const downloadSchema = z.object({ fileName: z.string(), disposition: z.enum(["inline", "attachment"]) });

type DevStorageConfigType = { dataDir: string; baseUrl: string; secret: string };
type RangeType = { start: number; end: number };

const toEtag = (body: Uint8Array): string => createHash("md5").update(body).digest("hex");

function parseRange(header: string | null, size: number): RangeType | "unsatisfiable" | null {
  const [, first = "", last = ""] = /^bytes=(\d*)-(\d*)$/.exec(header ?? "") ?? [];
  if (!first && !last) {
    return null;
  }
  const start = first ? Number(first) : Math.max(size - Number(last), 0);
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  if (first && last && Number(last) < start) {
    return null;
  }
  return start > end ? "unsatisfiable" : { start, end };
}

export function createDevStorage({ dataDir, baseUrl, secret }: DevStorageConfigType) {
  const links = createDevLinks({ baseUrl, secret });
  const objectsDir = join(dataDir, "files", "objects");
  const uploadsDir = join(dataDir, "files", "uploads");

  const bodyPath = (key: string) => join(objectsDir, toFileName(key, "bin"));
  const infoPath = (key: string) => join(objectsDir, toFileName(key, "json"));
  const uploadDir = (uploadId: string) => join(uploadsDir, toFileName(uploadId, "upload"));
  const partPath = (uploadId: string, partNumber: number) => join(uploadDir(uploadId), `${partNumber}.part`);

  async function openObject(key: string, range?: RangeType): Promise<ReadableStream<Uint8Array> | null> {
    try {
      const file = await open(bodyPath(key));
      return Readable.toWeb(file.createReadStream(range)) as ReadableStream<Uint8Array>;
    } catch (error) {
      if (isMissingFile(error)) {
        return null;
      }
      throw error;
    }
  }

  async function readUpload(key: string, uploadId: string) {
    const upload = uploadSchema.nullable().parse(await readDevJson(join(uploadDir(uploadId), "upload.json")));
    if (upload?.key !== key) {
      throw new Error("NoSuchUpload: the multipart upload does not exist");
    }
    return upload;
  }

  const storage: StoragePortType = {
    createUploadRequest: ({ key, contentType, size, expiresInSeconds }) =>
      Promise.resolve({
        method: "PUT",
        url: links.create({ method: "PUT", key, params: { contentType, size: String(size) } }, expiresInSeconds),
        headers: { "content-type": contentType, "if-none-match": "*" },
      }),
    createDownloadUrl: ({ key, fileName, disposition, expiresInSeconds }) =>
      Promise.resolve(links.create({ method: "GET", key, params: { fileName, disposition } }, expiresInSeconds)),

    put: async ({ key, contentType, body }) => {
      await writeDevFile(bodyPath(key), body);
      await writeDevFile(infoPath(key), JSON.stringify({ size: body.byteLength, contentType }));
    },

    head: async (key) => objectSchema.nullable().parse(await readDevJson(infoPath(key))),

    read: (key) => openObject(key),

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

  async function receive(request: Request, key: string, params: Record<string, string>): Promise<Response> {
    const { contentType, size } = uploadParamsSchema.parse(params);
    const { headers } = request;
    if (headers.get("content-type") !== contentType || headers.get("if-none-match") !== "*") {
      return new Response("SignatureDoesNotMatch: the headers are not the signed ones", { status: 403 });
    }
    const body = new Uint8Array(await request.arrayBuffer());
    if (body.byteLength !== size) {
      return new Response("SignatureDoesNotMatch: the size is not the signed one", { status: 403 });
    }
    if (await storage.head(key)) {
      return new Response("PreconditionFailed: the object already exists", { status: 412 });
    }
    await storage.put({ key, contentType, body });
    return new Response(null, { status: 200 });
  }

  async function serve(request: Request, key: string, params: Record<string, string>): Promise<Response> {
    const object = await storage.head(key);
    if (!object) {
      return new Response("NoSuchKey: the object does not exist", { status: 404 });
    }

    const range = parseRange(request.headers.get("range"), object.size);
    if (range === "unsatisfiable") {
      return new Response(null, { status: 416, headers: { "content-range": `bytes */${object.size}` } });
    }

    const headers = new Headers({
      "content-type": object.contentType,
      "content-length": String(range ? range.end - range.start + 1 : object.size),
      "content-disposition": toContentDisposition(downloadSchema.parse(params)),
      "accept-ranges": "bytes",
      "x-content-type-options": "nosniff",
      "content-security-policy": "frame-ancestors 'self'; sandbox",
      "x-frame-options": "SAMEORIGIN",
    });
    if (range) {
      headers.set("content-range", `bytes ${range.start}-${range.end}/${object.size}`);
    }
    const body = await openObject(key, range ?? undefined);
    return new Response(body as ConstructorParameters<typeof Response>[0], { status: range ? 206 : 200, headers });
  }

  return {
    ...storage,
    handleDevRequest: async (request: Request): Promise<Response> => {
      const link = links.verify(request);
      if (!link) {
        return new Response("AccessDenied: the link is wrong or has expired", { status: 403 });
      }
      return request.method === "PUT" ? receive(request, link.key, link.params) : serve(request, link.key, link.params);
    },
  };
}
