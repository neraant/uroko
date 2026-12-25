import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import type { FileDtoType, UploadDtoType } from "@workspace/contract/file/file.schema";
import { NetworkError } from "@/shared/error/network.error";
import { orpc } from "@/shared/orpc/orpc.client";

type UploadOptionsType = { signal: AbortSignal; onProgress: (percent: number) => void };

export async function uploadFile(file: File, { signal, onProgress }: UploadOptionsType): Promise<FileDtoType> {
  const { id, request } = await orpc.file.createUpload.call({ name: file.name, size: file.size }, { signal });
  await sendToStorage(file, request, { signal, onProgress });
  return orpc.file.completeUpload.call({ id }, { signal });
}

function sendToStorage(
  file: File,
  { method, url, headers }: UploadDtoType["request"],
  { signal, onProgress }: UploadOptionsType,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const refuse = () =>
      reject(Object.assign(new Error("The storage refused the file"), { code: FileErrorCode.UploadFailed }));
    const fail = () => reject(new NetworkError());

    request.upload.onprogress = ({ loaded, total }) => onProgress(Math.floor((loaded / total) * 100));
    request.onload = () => (request.status >= 200 && request.status < 300 ? resolve() : refuse());
    request.onerror = fail;
    request.onabort = fail;
    signal.addEventListener("abort", () => request.abort(), { once: true });

    request.open(method, url);
    for (const [name, value] of Object.entries(headers)) {
      request.setRequestHeader(name, value);
    }
    request.send(file);
  });
}
