"use client";

import { Locale, localeSchema } from "@workspace/contract/shared/locale.schema";
import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@workspace/design-system/components/ui/dropdown-menu";
import { useLocale, useTranslations } from "next-intl";
import { LANGUAGE_NAMES } from "@/shared/i18n/language-names.const";
import { useChangeLocale } from "@/shared/i18n/use-change-locale";

export function LocaleMenu() {
  const t = useTranslations("common.language");
  const current = useLocale();
  const { change, isPending } = useChangeLocale();

  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>{t("label")}</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={current} onValueChange={(value) => change(localeSchema.parse(value))}>
        {Object.values(Locale).map((locale) => (
          <DropdownMenuRadioItem key={locale} value={locale} lang={locale} disabled={isPending}>
            {LANGUAGE_NAMES[locale]}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuGroup>
  );
}
