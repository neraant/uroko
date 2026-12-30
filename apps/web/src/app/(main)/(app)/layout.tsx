import { UserRole } from "@workspace/contract/auth/auth.schema";
import type { PropsWithChildren } from "react";
import { requireActor } from "@/app/_server/require-actor";
import { GoogleReconnectBanner } from "@/module/google/components/google-reconnect-banner";
import { NotificationMenuItem, NotificationIconButton } from "@/module/notification/components/notification-center";
import { NotificationSync } from "@/module/notification/components/notification-sync";
import { ProfileSync } from "@/module/profile/components/profile-sync";
import { AppShell } from "@/shared/navigation/app-shell";

export default async function Layout({ children }: PropsWithChildren) {
  const { name, role } = await requireActor();
  const hasNotifications = role !== UserRole.Admin;

  return (
    <AppShell
      user={{ name, role }}
      footerItem={hasNotifications && <NotificationMenuItem />}
      phoneAction={hasNotifications && <NotificationIconButton />}
    >
      <ProfileSync />
      {hasNotifications && <NotificationSync />}
      {role === UserRole.Tutor && <GoogleReconnectBanner />}
      {children}
    </AppShell>
  );
}
