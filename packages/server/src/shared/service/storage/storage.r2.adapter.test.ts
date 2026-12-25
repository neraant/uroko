import { describe, expect, it } from "vitest";
import { createR2Storage } from "#src/shared/service/storage/storage.r2.adapter";

describe("R2 storage", () => {
  const storage = createR2Storage({
    endpoint: "https://account.r2.cloudflarestorage.com",
    accessKeyId: "id",
    secretAccessKey: "secret",
    bucket: "uroko",
  });

  it("signs the type and size of an upload and a ban on replacing, but no checksum of an empty body", async () => {
    const { url } = await storage.createUploadRequest({
      key: "chat/1",
      contentType: "image/png",
      size: 5,
      expiresInSeconds: 60,
    });
    const { origin, pathname, searchParams } = new URL(url);

    expect(origin + pathname).toBe("https://account.r2.cloudflarestorage.com/uroko/chat/1");
    expect(searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host;if-none-match");
    expect(searchParams.get("X-Amz-Expires")).toBe("60");
    expect(url).not.toMatch(/checksum/i);
  });
});
