import { describe, expect, it } from "vitest";
import { createR2Storage } from "#src/shared/service/storage/storage.r2.adapter";

describe("R2 storage", () => {
  const storage = createR2Storage({
    endpoint: "https://account.r2.cloudflarestorage.com",
    accessKeyId: "id",
    secretAccessKey: "secret",
    bucket: "uroko",
  });

  it("signs the content type of an upload and no checksum, which R2 would compare with the file", async () => {
    const { url } = await storage.createUploadRequest({
      key: "chat/1",
      contentType: "image/png",
      expiresInSeconds: 60,
    });
    const { origin, pathname, searchParams } = new URL(url);

    expect(origin + pathname).toBe("https://account.r2.cloudflarestorage.com/uroko/chat/1");
    expect(searchParams.get("X-Amz-SignedHeaders")).toBe("content-type;host");
    expect(searchParams.get("X-Amz-Expires")).toBe("60");
    expect(url).not.toMatch(/checksum/i);
  });
});
