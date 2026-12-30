import { SUMMARY_MAX_LENGTH } from "@workspace/contract/lesson/lesson-outcome.schema";
import { textSchema } from "@workspace/contract/shared/text.schema";
import { z } from "zod";

export const summaryFormSchema = z.object({ summary: textSchema.max(SUMMARY_MAX_LENGTH) });
export type SummaryFormType = z.infer<typeof summaryFormSchema>;
