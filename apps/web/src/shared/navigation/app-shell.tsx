"use client";

import type { ActorType } from "@workspace/contract/auth/auth.schema";
import { LogoMark } from "@workspace/design-system/components/illustrations/logo-mark";
import { SidebarLayout } from "@workspace/design-system/components/layout/sidebar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { PropsWithChildren, ReactNode } from "react";
import { useSignOut } from "@/shared/auth/use-sign-out";
import { LocaleMenu } from "@/shared/i18n/locale-menu";
import { NAVIGATION_ITEMS } from "@/shared/navigation/navigation-items.const";

type AppShellProps = PropsWithChildren<{
  user: Pick<ActorType, "name" | "role">;
  footerItem?: ReactNode;
  phoneAction?: ReactNode;
}>;

export function AppShell({ user, footerItem, phoneAction, children }: AppShellProps) {
  const t = useTranslations("common");
  const pathname = usePathname();
  const signOut = useSignOut();
  const items = NAVIGATION_ITEMS[user.role];

  return (
    <SidebarLayout
      title={t("app.title")}
      logo={<LogoMark />}
      homeHref={items[0].href}
      items={items.map((item) => ({ ...item, label: t(`navigation.${item.label}`) }))}
      pathname={pathname}
      user={user}
      accountMenu={<LocaleMenu />}
      footerItem={footerItem}
      phoneAction={phoneAction}
      signOutLabel={t("signOut")}
      onSignOut={signOut}
      linkAs={Link}
    >
      {children}
    </SidebarLayout>
  );
}
