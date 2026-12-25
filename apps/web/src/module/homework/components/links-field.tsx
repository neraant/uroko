"use client";

import { HOMEWORK_LINKS_MAX } from "@workspace/contract/homework/homework.schema";
import { TextField } from "@workspace/design-system/components/forms/text-field";
import { Button } from "@workspace/design-system/components/ui/button";
import { FieldLegend, FieldSet } from "@workspace/design-system/components/ui/field";
import { PlusIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { type UseFormReturn, useWatch } from "react-hook-form";
import type { HomeworkFormType } from "@/module/homework/schema/homework-form.schema";

type LinksFieldProps = {
  form: UseFormReturn<HomeworkFormType>;
};

export function LinksField({ form }: LinksFieldProps) {
  const t = useTranslations("homework.form");
  const { control, setValue, clearErrors } = form;
  const links = useWatch({ control, name: "links" });

  function changeLinks(newLinks: string[]) {
    clearErrors("links");
    setValue("links", newLinks, { shouldDirty: true });
  }

  return (
    <FieldSet>
      <FieldLegend variant="label">{t("links")}</FieldLegend>
      {links.map((_, index) => (
        <div key={index} className="flex items-start gap-2">
          <TextField
            control={control}
            name={`links.${index}`}
            label={t("link", { number: index + 1 })}
            type="url"
            inputMode="url"
            placeholder="https://"
            autoComplete="off"
          />
          <Button
            variant="ghost"
            size="icon"
            className="mt-7"
            aria-label={t("removeLink", { number: index + 1 })}
            onClick={() => changeLinks(links.filter((__, position) => position !== index))}
          >
            <XIcon />
          </Button>
        </div>
      ))}
      {links.length < HOMEWORK_LINKS_MAX && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => changeLinks([...links, ""])}>
          <PlusIcon />
          {t("addLink")}
        </Button>
      )}
    </FieldSet>
  );
}
