import { newPasswordSchema } from "@workspace/contract/auth/auth.schema";
import { z } from "zod";

export const resetPasswordSchema = z.object({ newPassword: newPasswordSchema });

export type ResetPasswordFormType = z.infer<typeof resetPasswordSchema>;
