import type { StoragePortType } from "#src/shared/service/storage/storage.port";

type DispositionType = Pick<Parameters<StoragePortType["createDownloadUrl"]>[0], "fileName" | "disposition">;

export function toContentDisposition({ fileName, disposition }: DispositionType): string {
  const safeName = fileName.replace(/[\p{Surrogate}\p{Control}]/gu, "_");
  const asciiName = safeName.replace(/[^\x20-\x7e]|["\\%]/gu, "_");
  const encodedName = encodeURIComponent(safeName).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${disposition}; filename="${asciiName}"; filename*=UTF-8''${encodedName}`;
}
