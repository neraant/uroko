import { z } from "zod";

export const UserRole = { Tutor: "tutor", Student: "student", Admin: "admin" } as const;
export type UserRoleType = (typeof UserRole)[keyof typeof UserRole];

const MINIMUM_PASSWORD_LENGTH = 8;
const MAXIMUM_PASSWORD_LENGTH = 128;

export const newPasswordSchema = z.string().min(MINIMUM_PASSWORD_LENGTH).max(MAXIMUM_PASSWORD_LENGTH);

export const actorSchema = z.object({
  userId: z.string().min(1),
  email: z.email(),
  name: z.string(),
  role: z.enum(UserRole),
});
export type ActorType = z.infer<typeof actorSchema>;
