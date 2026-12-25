import type { FileDtoType } from "@workspace/contract/file/file.schema";

export function toFileDto({ id, name, contentType, size }: FileDtoType): FileDtoType {
  return { id, name, contentType, size };
}
