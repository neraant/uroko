"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { WelcomeIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { CircleCheckIcon, CircleIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { SectionCard } from "@/shared/layout/section-card";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

export function FirstSteps() {
  use(browser());
  const t = useTranslations("dashboard.firstSteps");
  const { data } = useSuspenseQuery(orpc.dashboard.firstSteps.queryOptions({ staleTime: 0 }));

  if (data === null) {
    return null;
  }
  const invitationPath = data.studentToInviteId ? `${routes.students}/${data.studentToInviteId}` : routes.students;
  const steps = [
    { key: "student", isDone: data.hasStudent, href: routes.students },
    { key: "lesson", isDone: data.hasLesson, href: routes.newLesson },
    { key: "invitation", isDone: data.hasInvitation, href: invitationPath },
  ] as const;

  return (
    <SectionCard title={t("title")}>
      <Row gap="xl">
        <Column as="ol" gap="lg" className="flex-1 basis-60">
          {steps.map(({ key, isDone, href }) => (
            <Row key={key} as="li" align="start" wrap={false}>
              {isDone ? (
                <CircleCheckIcon role="img" aria-label={t("done")} className="size-5 shrink-0 text-mint-text" />
              ) : (
                <CircleIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              )}
              <Column gap="xs" minWidth="0">
                {isDone ? (
                  <Typography as="span" variant="label" color="muted">
                    {t(`steps.${key}.title`)}
                  </Typography>
                ) : (
                  <Link href={href} className="rounded-sm text-sm font-semibold underline focus-ring">
                    {t(`steps.${key}.title`)}
                  </Link>
                )}
                <Typography variant="text-sm" color="muted">
                  {t(`steps.${key}.description`)}
                </Typography>
              </Column>
            </Row>
          ))}
        </Column>
        <WelcomeIllustration className="mx-auto hidden sm:block" />
      </Row>
    </SectionCard>
  );
}
