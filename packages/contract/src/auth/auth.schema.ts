import { z } from "zod";

export const UserRole = { Tutor: "tutor", Student: "student", Admin: "admin" } as const;
export type UserRoleType = (typeof UserRole)[keyof typeof UserRole];

export const actorSchema = z.object({
  userId: z.string().min(1),
  email: z.email(),
  name: z.string(),
  role: z.enum(UserRole),
});
export type ActorType = z.infer<typeof actorSchema>;
