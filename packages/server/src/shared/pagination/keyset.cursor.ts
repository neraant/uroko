import { z } from "zod";
import { ValidationError } from "#src/shared/error/app.error";

export type KeysetType = { createdAt: Date; id: string };

const keysetSchema = z.object({
  createdAt: z.iso
    .datetime()
    .refine((value) => !value.startsWith("0000"))
    .transform((value) => new Date(value)),
  id: z.uuid(),
});

export function decodeCursor(cursor: string): KeysetType {
  const [createdAt, id] = Buffer.from(cursor, "base64url").toString().split("_");
  const parsed = keysetSchema.safeParse({ createdAt, id });
  if (!parsed.success) {
    throw new ValidationError("INVALID_CURSOR", "The cursor is invalid");
  }
  return parsed.data;
}

const encodeCursor = ({ createdAt, id }: KeysetType): string =>
  Buffer.from(`${createdAt.toISOString()}_${id}`).toString("base64url");

export function toPage<T extends KeysetType>(rows: T[], limit: number): { items: T[]; nextCursor: string | null } {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return { items, nextCursor: last && rows.length > limit ? encodeCursor(last) : null };
}
