import { type ActorType, UserRole, type UserRoleType } from "@workspace/contract/auth/auth.schema";
import { notFound, redirect } from "next/navigation";
import { getActor } from "@/app/_server/actor";
import { getRequestPath } from "@/app/_server/request-path";
import { getSavedPreferences } from "@/app/_server/saved-preferences";
import { getSignInPath } from "@/shared/routes.const";

export async function requireActor(): Promise<ActorType> {
  const actor = (await getActor()) ?? redirect(getSignInPath(await getRequestPath()));
  // Without them every time would silently be in UTC, so a failure has to reach the error screen.
  await getSavedPreferences();
  return actor;
}

export async function requireRole(role: UserRoleType): Promise<void> {
  const actor = await requireActor();
  if (actor.role !== role && actor.role !== UserRole.Admin) {
    notFound();
  }
}
