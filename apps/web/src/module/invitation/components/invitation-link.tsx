"use client";

import { useMutation } from "@tanstack/react-query";
import type { InvitationState, StudentAccessDtoType } from "@workspace/contract/invitation/invitation.schema";
import { Column } from "@workspace/design-system/components/layout/column";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { Input } from "@workspace/design-system/components/ui/input";
import { toast } from "@workspace/design-system/components/ui/toast";
import { CopyIcon } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useAccessMutation } from "@/module/invitation/hooks/use-access-mutation";
import { orpc } from "@/shared/orpc/orpc.client";

type InvitationLinkProps = {
  studentId: string;
  invitation: Extract<StudentAccessDtoType, { state: typeof InvitationState.Invited }>;
};

export function InvitationLink({ studentId: id, invitation: { url, email, expiresAt } }: InvitationLinkProps) {
  const t = useTranslations("invitation.access");
  const format = useFormatter();
  const locale = useLocale();
  const { onSuccess, onError } = useAccessMutation(id);
  const revoke = useMutation(orpc.invitation.revoke.mutationOptions({ onSuccess, onError }));
  const resend = useMutation(
    orpc.invitation.create.mutationOptions({
      onSuccess: (access) => {
        onSuccess(access);
        toast.add({ title: t("sentAgain"), type: "success" });
      },
      onError,
    }),
  );
  const isPending = resend.isPending || revoke.isPending;
  const date = format.dateTime(expiresAt, "dateTime");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.add({ title: t("copied"), type: "success" });
    } catch {
      toast.add({ title: t("copyFailed"), type: "error" });
    }
  }

  return (
    <Column gap="sm">
      <Card.Description className="break-words">
        {email ? t("sentTo", { email, date }) : t("linkOnly", { date })}
      </Card.Description>
      <Input readOnly value={url} aria-label={t("link")} onFocus={(event) => event.target.select()} />
      <Row gap="sm">
        <Button variant="outline" onClick={copy}>
          <CopyIcon aria-hidden />
          {t("copy")}
        </Button>
        {email && (
          <Button variant="outline" disabled={isPending} onClick={() => resend.mutate({ id, email, locale })}>
            {t("sendAgain")}
          </Button>
        )}
        <Button variant="ghost" disabled={isPending} onClick={() => revoke.mutate({ id })}>
          {t("revoke")}
        </Button>
      </Row>
    </Column>
  );
}
