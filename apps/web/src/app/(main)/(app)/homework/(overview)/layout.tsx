import { UserRole } from "@workspace/contract/auth/auth.schema";
import { PageContainer } from "@workspace/design-system/components/layout/page";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { PropsWithChildren } from "react";
import { requireActor } from "@/app/_server/require-actor";
import { HomeworkNav } from "@/module/homework/components/homework-nav";
import { routes } from "@/shared/routes.const";

export default async function Layout({ children }: PropsWithChildren) {
  const { role } = await requireActor();
  const t = await getTranslations("homework.list");
  const isStudent = role === UserRole.Student;

  return (
    <PageContainer
      title={t("title")}
      actions={
        !isStudent && (
          <Link href={routes.homeworkNew} className={buttonVariants()}>
            {t("create")}
          </Link>
        )
      }
    >
      {!isStudent && <HomeworkNav />}
      {children}
    </PageContainer>
  );
}
