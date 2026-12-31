"use client";

import { buttonVariants } from "@workspace/design-system/components/ui/button";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { routes } from "@/shared/routes.const";

export function NewHomeworkLink({ studentId }: { studentId: string }) {
  const t = useTranslations("homework.list");

  return (
    <Link href={`${routes.homeworkNew}?student=${studentId}`} className={buttonVariants({ className: "self-start" })}>
      {t("create")}
    </Link>
  );
}
