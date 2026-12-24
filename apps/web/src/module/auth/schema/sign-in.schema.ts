import { z } from "zod";
import { authTexts } from "@/module/auth/const/texts.const";

export const signInSchema = z.object({
  email: z.email(authTexts.validation.emailInvalid),
  password: z.string().min(1, authTexts.validation.passwordRequired),
});

export type SignInFormType = z.infer<typeof signInSchema>;
