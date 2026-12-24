"use client";

import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { toast } from "@workspace/design-system/components/ui/toast";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { NetworkError } from "@/shared/error/network.error";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { changeLocale } from "@/shared/i18n/locale.action";

const LANGUAGE_NAMES: Record<LocaleType, string> = { en: "English", ru: "Русский" };

export function LocaleSwitcher() {
  const t = useTranslations("common.language");
  const toErrorMessage = useErrorMessage();
  const current = useLocale();
  const [isPending, startTransition] = useTransition();

  function change(locale: LocaleType) {
    startTransition(async () => {
      try {
        await changeLocale(locale);
      } catch (error) {
        toast.add({ title: toErrorMessage(error instanceof TypeError ? new NetworkError() : error), type: "error" });
      }
    });
  }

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
