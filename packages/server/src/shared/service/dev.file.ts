import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export async function writeDevFile(path: string, content: string | Uint8Array): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const draftPath = `${path}.${randomUUID()}.tmp`;
  await writeFile(draftPath, content);
  await rename(draftPath, path);
}

export async function readDevJson(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (isMissingFile(error)) {
      return null;
    }
    throw error;
  }
}

export function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

// Encodes slashes, and the suffix keeps "." and ".." from being directories.
export function toFileName(value: string, extension: string): string {
  return `${encodeURIComponent(value)}.${extension}`;
}
