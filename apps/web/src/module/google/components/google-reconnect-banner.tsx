"use client";

import { useQuery } from "@tanstack/react-query";
import { GoogleConnectionStatus } from "@workspace/contract/google/google.schema";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

/** It adds to every screen, so it waits and fails silently instead of suspending the page. */
export function GoogleReconnectBanner() {
  const t = useTranslations("google");
  const pathname = usePathname();
  const { data: connection } = useQuery(orpc.google.getConnection.queryOptions());
  const isLost = connection?.status === GoogleConnectionStatus.ReconnectNeeded;
  const hasNoCalendar = connection?.calendarId === null;
  if (pathname === routes.settingsGoogle || (!isLost && !hasNoCalendar)) {
    return null;
  }
  const texts = isLost ? "reconnect" : "connection.noCalendar";

  return (
    <Banner
      variant="warning"
      className="mb-6"
      title={t(`${texts}.title`)}
      actions={
        <Link href={routes.settingsGoogle} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {isLost ? t("reconnect.submit") : t("connection.chooseCalendar")}
        </Link>
      }
    >
      {t(`${texts}.description`)}
    </Banner>
  );
}
