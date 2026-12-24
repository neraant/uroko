"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Row } from "@workspace/design-system/components/layout/row";
import { Button } from "@workspace/design-system/components/ui/button";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { useTranslations } from "next-intl";
import { addSamplesMutation, devMailQuery } from "@/module/dev-mail/utils/dev-mail.query";
import { useErrorMessage } from "@/shared/error/use-error-message";

export function DevMailActions() {
  const t = useTranslations("notification.devMail");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries(devMailQuery);
  const addSamples = useMutation({ ...addSamplesMutation, onSuccess: refresh });

  return (
    <Row gap="sm">
      {addSamples.isError && <FormError>{toErrorMessage(addSamples.error)}</FormError>}
      <Button variant="outline" onClick={refresh}>
        {t("refresh")}
      </Button>
      <Button disabled={addSamples.isPending} onClick={() => addSamples.mutate()}>
        {t("addSamples")}
      </Button>
    </Row>
  );
}
