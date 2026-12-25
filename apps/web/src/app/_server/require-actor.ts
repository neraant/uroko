import { type ActorType, UserRole, type UserRoleType } from "@workspace/contract/auth/auth.schema";
import { notFound, redirect } from "next/navigation";
import { getActor } from "@/app/_server/actor";
import { getRequestPath } from "@/app/_server/request-path";
import { getSignInPath } from "@/shared/routes.const";

export async function requireActor(): Promise<ActorType> {
  return (await getActor()) ?? redirect(getSignInPath(await getRequestPath()));
}

export async function requireRole(role: UserRoleType): Promise<void> {
  const actor = await requireActor();
  if (actor.role !== role && actor.role !== UserRole.Admin) {
    notFound();
  }
}
