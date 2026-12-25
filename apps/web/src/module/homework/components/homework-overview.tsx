"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { HomeworkView } from "@workspace/contract/homework/homework.schema";
import { HomeworkIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkList } from "@/module/homework/components/homework-list";
import { orpc } from "@/shared/orpc/orpc.client";

export function HomeworkOverview() {
  use(browser());
  const t = useTranslations("homework.list.empty");
  const { data } = useSuspenseQuery(orpc.auth.me.queryOptions());

  return data.workspace.role === UserRole.Student ? (
    <EmptyState illustration={<HomeworkIllustration />} title={t("title")} description={t("description")} />
  ) : (
    <HomeworkList view={HomeworkView.Assigned} />
  );
}
