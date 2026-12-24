import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { PropsWithChildren } from "react";
import { requireRole } from "@/app/_server/require-actor";

export default async function Layout({ children }: PropsWithChildren) {
  await requireRole(UserRole.Tutor);
  return children;
}
