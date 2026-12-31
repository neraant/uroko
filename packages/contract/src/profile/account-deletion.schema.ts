import { z } from "zod";
import { UserRole } from "#src/auth/auth.schema";

export const DeletionLoss = {
  Students: "students",
  Groups: "groups",
  Tutors: "tutors",
  Lessons: "lessons",
  Homework: "homework",
  Boards: "boards",
  Messages: "messages",
  Files: "files",
  Payments: "payments",
} as const;
export type DeletionLossType = (typeof DeletionLoss)[keyof typeof DeletionLoss];
export type DeletionLossesType = Partial<Record<DeletionLossType, number>>;

export const DELETION_PATH = "/settings/account/delete";
export const DELETION_TOKEN_PARAM = "token";

export const accountDeletionDtoSchema = z.object({
  losses: z.array(z.object({ kind: z.enum(DeletionLoss), count: z.int().positive() })),
  role: z.enum(UserRole),
  isLastAdmin: z.boolean(),
});
export type AccountDeletionDtoType = z.infer<typeof accountDeletionDtoSchema>;

export const confirmDeletionInputSchema = z.object({ token: z.string().min(1).max(200) });
export type ConfirmDeletionInputType = z.infer<typeof confirmDeletionInputSchema>;
