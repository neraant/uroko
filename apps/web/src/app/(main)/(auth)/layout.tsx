import { redirect } from "next/navigation";
import type { PropsWithChildren } from "react";
import { getActor } from "@/app/_server/actor";
import { EntryCard } from "@/shared/layout/entry-card";
import { routes } from "@/shared/routes.const";

export default async function Layout({ children }: PropsWithChildren) {
  if (await getActor()) {
    redirect(routes.home);
  }

  return <EntryCard>{children}</EntryCard>;
}
