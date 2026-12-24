import { z } from "zod";

export const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type SignInFormType = z.infer<typeof signInSchema>;
