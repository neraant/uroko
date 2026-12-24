"use client";

import { Locale } from "@workspace/contract/shared/locale.schema";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { useLocale, useTranslations } from "next-intl";
import { LANGUAGE_NAMES } from "@/shared/i18n/language-names.const";
import { useChangeLocale } from "@/shared/i18n/use-change-locale";

export function LocaleSwitcher() {
  const t = useTranslations("common.language");
  const current = useLocale();
  const { change, isPending } = useChangeLocale();

  return (
    <Row gap="xs" role="group" aria-label={t("label")}>
      {Object.values(Locale).map((locale) => (
        <Button
          key={locale}
          lang={locale}
          variant={locale === current ? "secondary" : "ghost"}
          size="sm"
          aria-pressed={locale === current}
          disabled={isPending}
          onClick={() => change(locale)}
        >
          {LANGUAGE_NAMES[locale]}
        </Button>
      ))}
    </Row>
  );
}
