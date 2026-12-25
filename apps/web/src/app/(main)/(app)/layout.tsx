import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { PropsWithChildren } from "react";
import { requireActor } from "@/app/_server/require-actor";
import { GoogleReconnectBanner } from "@/module/google/components/google-reconnect-banner";
import { ProfileSync } from "@/module/profile/components/profile-sync";
import { AppShell } from "@/shared/navigation/app-shell";

export default async function Layout({ children }: PropsWithChildren) {
  const { name, role } = await requireActor();
  return (
    <AppShell user={{ name, role }}>
      <ProfileSync />
      {role === UserRole.Tutor && <GoogleReconnectBanner />}
      {children}
    </AppShell>
  );
}
