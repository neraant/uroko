import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDevStorage } from "#src/shared/service/storage/storage.dev.adapter";
import { MIN_PART_SIZE } from "#src/shared/service/storage/storage.port";

const KEY = "recording/1.webm";

describe("dev storage", () => {
  let root: string;
  let storage: ReturnType<typeof createDevStorage>;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "storage-"));
    storage = createDevStorage({ dataDir: join(root, "data"), baseUrl: "http://localhost:3000", secret: "secret" });
  });

  afterEach(async () => {
    vi.useRealTimers();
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

  describe("temporary links", () => {
    const FILE = { key: "chat/a b.txt", contentType: "text/plain" };

    const createUpload = (size: number) => storage.createUploadRequest({ ...FILE, size, expiresInSeconds: 60 });

    const send = ({ url, method, headers }: Awaited<ReturnType<typeof createUpload>>, body: string) =>
      storage.handleDevRequest(new Request(url, { method, body, headers }));

    const upload = async (body: string) => send(await createUpload(body.length), body);

    const createDownloadUrl = (fileName = "notes.txt") =>
      storage.createDownloadUrl({ key: FILE.key, fileName, disposition: "attachment", expiresInSeconds: 60 });

    const download = (url: string, headers: Record<string, string> = {}) =>
      storage.handleDevRequest(new Request(url, { headers }));

    it("uploads and downloads a file", async () => {
      expect((await upload("hello")).status).toBe(200);
      expect(await storage.head(FILE.key)).toEqual({ size: 5, contentType: "text/plain" });

      const response = await download(await createDownloadUrl("Урок 1.txt"));
      expect(await response.text()).toBe("hello");
      expect(response.headers.get("content-disposition")).toBe(
        "attachment; filename=\"____ 1.txt\"; filename*=UTF-8''%D0%A3%D1%80%D0%BE%D0%BA%201.txt",
      );
    });

    it("lets only our own pages show a file in a frame, and runs no scripts from it", async () => {
      await upload("hello");
      const { headers } = await download(await createDownloadUrl());

      expect(headers.get("content-security-policy")).toBe("frame-ancestors 'self'; sandbox");
      expect(headers.get("x-frame-options")).toBe("SAMEORIGIN");
      expect(headers.get("x-content-type-options")).toBe("nosniff");
    });

    it("refuses an upload with another content type", async () => {
      const request = await createUpload(5);
      const headers = { ...request.headers, "content-type": "text/html" };

      expect((await send({ ...request, headers }, "hello")).status).toBe(403);
      expect(await storage.head(FILE.key)).toBeNull();
    });

    it("refuses an upload of another size", async () => {
      expect((await send(await createUpload(5), "hello!")).status).toBe(403);
      expect(await storage.head(FILE.key)).toBeNull();
    });

    it("does not let a link replace a file that is already there", async () => {
      const request = await createUpload(5);
      expect((await send(request, "hello")).status).toBe(200);

      expect((await send(request, "other")).status).toBe(412);
      expect((await send({ ...request, headers: { "content-type": FILE.contentType } }, "other")).status).toBe(403);
      expect((await readAll(FILE.key)).toString()).toBe("hello");
    });

    it("stops working when the time is over", async () => {
      await upload("hello");
      const url = await createDownloadUrl();
      vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 59_000 });
      expect((await download(url)).status).toBe(200);

      vi.setSystemTime(Date.now() + 2_000);
      expect((await download(url)).status).toBe(403);
    });

    it("refuses a link that was changed", async () => {
      await upload("hello");
      await storage.put({ key: "chat/other", contentType: "text/plain", body: Buffer.from("secret") });
      const url = await createDownloadUrl();

      const later = new URL(url);
      later.searchParams.set("expiresAt", String(Date.now() + 3_600_000));
      const inline = new URL(url);
      inline.searchParams.set("disposition", "inline");
      const unsigned = new URL(url);
      unsigned.searchParams.delete("signature");
      const changed = [later.href, inline.href, unsigned.href, url.replace("a%20b.txt", "other")];

      for (const link of changed) {
        expect((await download(link)).status).toBe(403);
      }
      const overwrite = new Request(url, { method: "PUT", body: "x", headers: { "content-type": "text/plain" } });
      expect((await storage.handleDevRequest(overwrite)).status).toBe(403);
    });

    it.each([
      ["bytes=2-4", 206, "234", "bytes 2-4/10"],
      ["bytes=7-", 206, "789", "bytes 7-9/10"],
      ["bytes=-2", 206, "89", "bytes 8-9/10"],
      ["bytes=8-100", 206, "89", "bytes 8-9/10"],
      ["bytes=10-", 416, "", "bytes */10"],
    ])("serves the range %s, so that a video can be rewound", async (range, status, body, contentRange) => {
      await upload("0123456789");
      const response = await download(await createDownloadUrl(), { range });

      expect(response.status).toBe(status);
      expect(await response.text()).toBe(body);
      expect(response.headers.get("content-range")).toBe(contentRange);
    });
  });
});
