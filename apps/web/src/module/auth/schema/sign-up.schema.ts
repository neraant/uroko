import { newPasswordSchema } from "@workspace/contract/auth/auth.schema";
import { z } from "zod";

export const signUpSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  password: newPasswordSchema,
});

export type SignUpFormType = z.infer<typeof signUpSchema>;
