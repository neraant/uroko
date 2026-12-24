import { NotFoundIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { CalmTone } from "@workspace/design-system/components/layout/calm-tone";
import { buttonVariants } from "@workspace/design-system/components/ui/button";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { routes } from "@/shared/routes.const";

export function NotFoundState(props: Pick<ComponentProps<typeof CalmTone>, "as" | "className">) {
  const t = useTranslations("common.notFound");

  return (
    <CalmTone justify="center" {...props}>
      <EmptyState
        illustration={<NotFoundIllustration />}
        title={t("title")}
        titleAs="h1"
        description={t("description")}
        actions={
          <Link href={routes.home} className={buttonVariants()}>
            {t("goHome")}
          </Link>
        }
      />
    </CalmTone>
  );
}
