import { PageContainer } from "@workspace/design-system/components/layout/page";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { requireActor } from "@/app/_server/require-actor";
import { SettingsNav } from "@/shared/navigation/settings-nav";

export default async function Layout({ children }: PropsWithChildren) {
  const { role } = await requireActor();
  const t = await getTranslations("common.settings");

  return (
    <PageContainer title={t("title")}>
      <SettingsNav role={role} />
      {children}
    </PageContainer>
  );
}
