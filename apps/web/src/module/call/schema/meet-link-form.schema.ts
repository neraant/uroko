import { meetUrlSchema } from "@workspace/contract/lesson/lesson.schema";
import { z } from "zod";

export const meetLinkFormSchema = z.object({ meetUrl: meetUrlSchema });
export type MeetLinkFormType = z.input<typeof meetLinkFormSchema>;
