import { LogoMark } from "@workspace/design-system/components/illustrations/logo-mark";
import { Center } from "@workspace/design-system/components/layout/center";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Card } from "@workspace/design-system/components/ui/card";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import type { PropsWithChildren } from "react";
import { LocaleSwitcher } from "@/shared/i18n/locale-switcher";

export function EntryCard({ children }: PropsWithChildren) {
  const t = useTranslations("common.app");

  return (
    <Center>
      <Column align="center" gap="lg" padding="md" className="w-full">
        <Row gap="sm">
          <LogoMark className="size-10" />
          <Typography as="span" variant="heading-sm">
            {t("title")}
          </Typography>
        </Row>
        <Card as="main" width="sm" padding="lg" gap="xl">
          {children}
        </Card>
        <LocaleSwitcher />
      </Column>
    </Center>
  );
}
