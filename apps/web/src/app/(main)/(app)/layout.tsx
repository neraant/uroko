import type { PropsWithChildren } from "react";
import { requireActor } from "@/app/_server/require-actor";
import { AppShell } from "@/shared/navigation/app-shell";

export default async function Layout({ children }: PropsWithChildren) {
  const { name, role } = await requireActor();
  return <AppShell user={{ name, role }}>{children}</AppShell>;
}
