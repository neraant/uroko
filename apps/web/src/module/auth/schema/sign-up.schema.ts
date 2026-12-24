import { z } from "zod";

const MINIMUM_PASSWORD_LENGTH = 8;

export const signUpSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  password: z.string().min(MINIMUM_PASSWORD_LENGTH),
});

export type SignUpFormType = z.infer<typeof signUpSchema>;
