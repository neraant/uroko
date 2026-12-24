import { createHmac, timingSafeEqual } from "node:crypto";

type LinkType = { method: "GET" | "PUT"; key: string; params: Record<string, string> };

export function createDevLinks({ baseUrl, secret }: { baseUrl: string; secret: string }) {
  function toSignature(method: string, key: string, params: URLSearchParams): string {
    const signed = JSON.stringify(["dev-storage", method, key, [...params]]);
    return createHmac("sha256", secret).update(signed).digest("hex");
  }

  return {
    create: ({ method, key, params }: LinkType, expiresInSeconds: number): string => {
      const url = new URL(`/api/dev-storage/${encodeURIComponent(key)}`, baseUrl);
      const search = new URLSearchParams({ ...params, expiresAt: String(Date.now() + expiresInSeconds * 1000) });
      search.append("signature", toSignature(method, key, search));
      url.search = search.toString();
      return url.toString();
    },

    verify: ({ method, url }: Request): Pick<LinkType, "key" | "params"> | null => {
      const { pathname, searchParams } = new URL(url);
      const key = decodeURIComponent(pathname.split("/").at(-1) ?? "");
      const signature = Buffer.from(searchParams.get("signature") ?? "");
      searchParams.delete("signature");

      const expected = Buffer.from(toSignature(method, key, searchParams));
      const isSigned = signature.length === expected.length && timingSafeEqual(signature, expected);
      if (!isSigned || Number(searchParams.get("expiresAt")) <= Date.now()) {
        return null;
      }
      return { key, params: Object.fromEntries(searchParams) };
    },
  };
}
