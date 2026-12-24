import { z } from "zod";
import { authTexts, MINIMUM_PASSWORD_LENGTH } from "@/module/auth/const/texts.const";

export const signUpSchema = z.object({
  name: z.string().trim().min(1, authTexts.validation.nameRequired),
  email: z.email(authTexts.validation.emailInvalid),
  password: z.string().min(MINIMUM_PASSWORD_LENGTH, authTexts.validation.passwordTooShort),
});

export type SignUpFormType = z.infer<typeof signUpSchema>;
