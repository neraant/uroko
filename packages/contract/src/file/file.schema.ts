import { z } from "zod";
import { textSchema } from "#src/shared/text.schema";

export const createUploadInputSchema = z.object({
  name: textSchema.min(1).max(255).normalize("NFC"),
  size: z.int().min(0),
});
export type CreateUploadInputType = z.infer<typeof createUploadInputSchema>;

export const uploadDtoSchema = z.object({
  id: z.uuid(),
  request: z.object({ method: z.literal("PUT"), url: z.url(), headers: z.record(z.string(), z.string()) }),
});
export type UploadDtoType = z.infer<typeof uploadDtoSchema>;

export const completeUploadInputSchema = z.object({ id: z.uuid() });
export type CompleteUploadInputType = z.infer<typeof completeUploadInputSchema>;

export const fileDtoSchema = z.object({ id: z.uuid(), name: z.string(), contentType: z.string(), size: z.int() });
export type FileDtoType = z.infer<typeof fileDtoSchema>;

export const getFileInputSchema = z.object({ id: z.uuid() });
export type GetFileInputType = z.infer<typeof getFileInputSchema>;

export const usedSpaceSchema = z.object({ filesBytes: z.int(), recordingsBytes: z.int() });
export type UsedSpaceType = z.infer<typeof usedSpaceSchema>;
