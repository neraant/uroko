"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { ProfileErrorCode } from "@workspace/contract/profile/profile.error-code";
import { Column } from "@workspace/design-system/components/layout/column";
import { Banner } from "@workspace/design-system/components/ui/banner";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { orpc } from "@/shared/orpc/orpc.client";

export function DeletionLosses() {
  use(browser());
  const t = useTranslations("profile");
  const { data } = useSuspenseQuery(orpc.profile.getDeletion.queryOptions({ staleTime: 0 }));
  const { losses, role, isLastAdmin } = data;

  if (isLastAdmin) {
    return <Banner variant="warning" title={t(`errors.${ProfileErrorCode.LastAdmin}`)} />;
  }

  return (
    <Column gap="sm">
      <Typography>
        {losses.length > 0 || role === UserRole.Admin ? t(`deletion.intro.${role}`) : t(`deletion.empty.${role}`)}
      </Typography>
      {losses.length > 0 && (
        <ul aria-label={t("deletion.title")} className="list-disc pl-5">
          {losses.map(({ kind, count }) => (
            <li key={kind}>{t(`deletion.losses.${kind}`, { count })}</li>
          ))}
        </ul>
      )}
      {role === UserRole.Student && losses.length > 0 && (
        <Typography variant="text-sm" color="muted">
          {t("deletion.kept")}
        </Typography>
      )}
    </Column>
  );
}

function DeletionLossesSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      <Skeleton className="h-12" />
      <Skeleton className="h-36" />
    </Column>
  );
}

DeletionLosses.Skeleton = DeletionLossesSkeleton;
