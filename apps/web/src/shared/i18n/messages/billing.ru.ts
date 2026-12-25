import { BillingErrorCode } from "@workspace/contract/billing/billing.error-code";
import { ChargeKind } from "@workspace/contract/billing/charge.schema";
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
  charge: {
    list: {
      title: "Начисления",
      empty: {
        title: "Начислений пока нет",
        description: "Проведённые уроки начисляются сами. Остальное, например учебник, добавьте вручную.",
      },
    },
    kind: {
      [ChargeKind.Lesson]: "Урок",
      [ChargeKind.Manual]: "Начисление",
      [ChargeKind.Package]: "Пакет уроков",
    },
    withDiscount: "{amount} минус скидка {discount}",
    fields: {
      description: "За что",
      amount: "Сумма",
      discount: "Скидка",
      discountHint: "Сумма в деньгах, а не процент",
    },
    create: {
      open: "Добавить начисление",
      title: "Новое начисление",
    },
    edit: {
      open: "Изменить",
      title: "Изменить начисление",
    },
    discount: {
      open: "Скидка",
      title: "Скидка на урок",
    },
    delete: {
      open: "Удалить",
      title: "Удалить начисление?",
      description: "«{name}» исчезнет из начислений, и баланс изменится.",
      submit: "Удалить",
    },
    save: "Сохранить",
    cancel: "Отмена",
  },
  errors: {
    [BillingErrorCode.ChargeNotFound]: "Этого начисления больше нет. Обновите страницу.",
    [BillingErrorCode.StudentNotFound]: "Не удалось найти этого ученика",
    [BillingErrorCode.DiscountTooLarge]: "Скидка не может быть больше суммы",
  },
};
