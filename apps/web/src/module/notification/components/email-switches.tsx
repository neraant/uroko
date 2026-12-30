"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { SetEmailSwitchInputType } from "@workspace/contract/notification/notification-center.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Card } from "@workspace/design-system/components/ui/card";
import { Field, FieldContent, FieldLabel } from "@workspace/design-system/components/ui/field";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { Switch } from "@workspace/design-system/components/ui/switch";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { useTranslations } from "next-intl";
import { use, useId } from "react";
import { browser } from "react-dom";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { SectionCard } from "@/shared/layout/section-card";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 5;

export function EmailSwitches() {
  use(browser());
  const t = useTranslations("notification.emails");
  const { data } = useSuspenseQuery(orpc.notification.listEmailSwitches.queryOptions());

  if (data.items.length === 0) {
    return (
      <Typography variant="text-sm" color="muted">
        {t("none")}
      </Typography>
    );
  }
  return (
    <div className="max-w-xl">
      <SectionCard title={t("title")}>
        <Typography variant="text-sm" color="muted">
          {t("description")}
        </Typography>
        <Column gap="lg" className="my-3">
          {data.items.map((item) => (
            <EmailSwitch key={item.type} {...item} />
          ))}
        </Column>
        <Typography variant="text-sm" color="muted">
          {t("security")}
        </Typography>
      </SectionCard>
    </div>
  );
}

function EmailSwitch({ type, isEnabled }: SetEmailSwitchInputType) {
  const t = useTranslations("notification.emails.types");
  const id = useId();
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { mutate, isPending, variables } = useMutation(
    orpc.notification.setEmailSwitch.mutationOptions({
      onError: (error) => toast.add({ type: "error", title: toErrorMessage(error) }),
      onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.notification.listEmailSwitches.key() }),
    }),
  );

  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor={id}>{t(type)}</FieldLabel>
      </FieldContent>
      <Switch
        id={id}
        checked={isPending ? variables.isEnabled : isEnabled}
        disabled={isPending}
        onCheckedChange={(checked) => mutate({ type, isEnabled: checked })}
      />
    </Field>
  );
}

function EmailSwitchesSkeleton() {
  return (
    <Card className="max-w-xl" gap="md" aria-hidden>
      <Skeleton className="h-7 w-24" />
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} className="h-6 w-full" />
      ))}
    </Card>
  );
}

EmailSwitches.Skeleton = EmailSwitchesSkeleton;
