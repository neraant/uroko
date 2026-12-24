import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDevStorage } from "#src/shared/service/storage/storage.dev.adapter";
import { MIN_PART_SIZE, type StoragePortType } from "#src/shared/service/storage/storage.port";

const KEY = "recording/1.webm";

describe("dev storage", () => {
  let root: string;
  let storage: StoragePortType;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "storage-"));
    storage = createDevStorage({ dataDir: join(root, "data"), baseUrl: "http://localhost:3000" });
  });

  afterEach(async () => {
    await rm(root, { recursive: true });
  });

  async function readAll(key: string): Promise<Buffer> {
    const chunks: Uint8Array[] = [];
    for await (const chunk of (await storage.read(key)) ?? []) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  async function uploadParts(...sizes: number[]) {
    const uploadId = await storage.createMultipartUpload({ key: KEY, contentType: "video/webm" });
    const bodies = sizes.map((size, index) => Buffer.alloc(size, index + 1));
    const parts = [];
    for (const [index, body] of bodies.entries()) {
      parts.push(await storage.uploadPart({ key: KEY, uploadId, partNumber: index + 1, body }));
    }
    return { uploadId, parts, content: Buffer.concat(bodies) };
  }

  it("joins the parts in order", async () => {
    const { uploadId, parts, content } = await uploadParts(MIN_PART_SIZE, MIN_PART_SIZE, 10);
    expect(await storage.head(KEY)).toBeNull();

    await storage.completeMultipartUpload({ key: KEY, uploadId, parts });

    expect(await storage.head(KEY)).toEqual({ size: content.length, contentType: "video/webm" });
    expect((await readAll(KEY)).equals(content)).toBe(true);
  });

  it.each([
    ["a small part that is not the last", [10, 10]],
    ["parts of different sizes", [MIN_PART_SIZE, MIN_PART_SIZE + 1, 10]],
    ["a last part bigger than the others", [MIN_PART_SIZE, MIN_PART_SIZE + 1]],
  ])("refuses %s, as R2 does", async (_name, sizes) => {
    const { uploadId, parts } = await uploadParts(...sizes);

    await expect(storage.completeMultipartUpload({ key: KEY, uploadId, parts })).rejects.toThrow("InvalidPart");
    expect(await storage.head(KEY)).toBeNull();
  });

  it("forgets an aborted upload", async () => {
    const { uploadId, parts } = await uploadParts(10);
    await storage.abortMultipartUpload({ key: KEY, uploadId });

    await expect(storage.completeMultipartUpload({ key: KEY, uploadId, parts })).rejects.toThrow("NoSuchUpload");
  });

  it("keeps every key inside the data folder", async () => {
    const body = Buffer.from("x");
    for (const key of ["../../escaped", "..", "/etc/escaped", "a", "a/b"]) {
      await storage.put({ key, contentType: "text/plain", body });
      expect(await readAll(key)).toEqual(body);
    }

    expect(await readdir(root)).toEqual(["data"]);
    expect(await readdir(join(root, "data"))).toEqual(["files"]);
  });
});
