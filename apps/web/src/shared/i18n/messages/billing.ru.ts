import type { billingEn } from "@/shared/i18n/messages/billing.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const billingRu: TranslationType<typeof billingEn> = {
  page: {
    title: "Оплата",
    empty: {
      title: "Начислений и оплат пока нет",
      description: "Здесь будут начисления, оплаты и баланс.",
    },
  },
};
