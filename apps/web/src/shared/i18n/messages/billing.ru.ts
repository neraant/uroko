import { PaymentErrorCode } from "@workspace/contract/billing/payment.error-code";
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
  balance: {
    debt: "Долг",
    prepayment: "Предоплата",
    settled: "Баланс",
    withTutor: "Репетитор: {name}",
  },
  account: {
    charges: "Начисления",
    noCharges: "Начислений пока нет",
    payments: "Оплаты",
    noPayments: "Оплат пока нет",
    kinds: {
      lesson: "Урок",
      manual: "Дополнительное начисление",
      package: "Пакет уроков",
    },
    states: {
      paid: "Оплачено",
      partly_paid: "Оплачено частично",
      unpaid: "Не оплачено",
    },
    discount: "Скидка {amount}",
    covered: "Оплачено {covered} из {due}",
  },
  lesson: {
    title: "Оплата",
    empty: "За этот урок пока ничего не начислено.",
  },
  payment: {
    record: "Записать оплату",
    edit: "Изменить оплату",
    actions: "Действия с оплатой {amount}, {date}",
    save: "Сохранить",
    cancel: "Отмена",
    delete: "Удалить",
    fields: {
      amount: "Сумма",
      paidOn: "Дата",
      method: "Способ оплаты",
      comment: "Комментарий",
      commentHint: "Ученик тоже его увидит.",
    },
    methods: {
      cash: "Наличные",
      card: "Карта",
      transfer: "Перевод",
      other: "Другое",
    },
    deletion: {
      title: "Удалить эту оплату?",
      description: "{amount} от {date} больше не войдёт в баланс. Запись останется в истории изменений.",
    },
  },
  history: {
    open: "История изменений",
    description: "Исправленные и удалённые оплаты, сначала новые.",
    empty: "Оплаты ещё не исправляли и не удаляли",
    corrected: "Исправлено",
    deleted: "Удалено",
    before: "Было",
    after: "Стало",
    byAdmin: "администратором",
  },
  errors: {
    [PaymentErrorCode.NotFound]: "Этой оплаты больше нет. Обновите страницу.",
    [PaymentErrorCode.LessonNotFound]: "Не удалось найти этот урок.",
  },
};
