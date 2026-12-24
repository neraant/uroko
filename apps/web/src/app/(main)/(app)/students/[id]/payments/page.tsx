"use client";

import { PaymentsIllustration } from "@workspace/design-system/components/illustrations/illustrations";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { useTranslations } from "next-intl";

export default function Page() {
  const t = useTranslations("student.card.empty");

  return <EmptyState illustration={<PaymentsIllustration />} title={t("payments")} />;
}
