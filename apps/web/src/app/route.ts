import { UserRole } from "@workspace/contract/auth/auth.schema";
import { redirect } from "next/navigation";
import { getActor } from "@/app/_server/actor";
import { routes } from "@/shared/routes.const";

export async function GET(): Promise<never> {
  const actor = await getActor();
  if (!actor) {
    redirect(routes.signIn);
  }
  redirect(actor.role === UserRole.Admin ? routes.admin : routes.dashboard);
}
