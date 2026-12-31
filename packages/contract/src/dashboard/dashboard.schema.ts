import { z } from "zod";

export const firstStepsDtoSchema = z
  .object({
    hasStudent: z.boolean(),
    hasLesson: z.boolean(),
    hasInvitation: z.boolean(),
    studentToInviteId: z.uuid().nullable(),
  })
  .nullable()
  .describe("Null when the tutor is not new any more: every step is done or a lesson has taken place");
export type FirstStepsDtoType = z.infer<typeof firstStepsDtoSchema>;
