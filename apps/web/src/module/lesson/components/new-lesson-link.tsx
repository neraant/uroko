"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { use } from "react";
import { browser } from "react-dom";
import { orpc } from "@/shared/orpc/orpc.client";
import { routes } from "@/shared/routes.const";

type NewLessonLinkProps = {
  audience?: string;
};

export function NewLessonLink({ audience }: NewLessonLinkProps) {
  use(browser());
  const t = useTranslations("lesson.create");
  const { data } = useSuspenseQuery(orpc.auth.me.queryOptions());

  if (data.workspace.role !== UserRole.Tutor) {
    return null;
  }

  return (
    <Link
      href={{ pathname: routes.newLesson, query: audience ? { with: audience } : undefined }}
      className={buttonVariants({ className: "self-start" })}
    >
      {t("title")}
    </Link>
  );
}
