import { textSchema } from "@workspace/contract/shared/text.schema";
import { NOTES_MAX_LENGTH } from "@workspace/contract/student/student.schema";
import { z } from "zod";

export const notesFormSchema = z.object({ notes: textSchema.max(NOTES_MAX_LENGTH) });
export type NotesFormType = z.infer<typeof notesFormSchema>;
