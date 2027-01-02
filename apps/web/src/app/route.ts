import { UserRole } from "@workspace/contract/auth/auth.schema";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getActor } from "@/app/_server/actor";
import { getLandingUrl, routes } from "@/shared/routes.const";

export async function GET(): Promise<never> {
  const actor = await getActor();
  if (!actor) {
    redirect(getLandingUrl(await getLocale()));
  }
  redirect(actor.role === UserRole.Admin ? routes.settings : routes.dashboard);
}
