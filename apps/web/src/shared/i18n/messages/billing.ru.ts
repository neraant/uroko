import { BillingErrorCode } from "@workspace/contract/billing/billing.error-code";
import { ChargeKind } from "@workspace/contract/billing/charge.schema";
import { PaymentErrorCode } from "@workspace/contract/billing/payment.error-code";
import { ReminderErrorCode } from "@workspace/contract/billing/reminder.error-code";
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
  debts: {
    title: "Долги",
    empty: "Вам никто не должен.",
    more: "И ещё {count, plural, one {# ученик} few {# ученика} many {# учеников} other {# ученика}}.",
    openPayments: "Открыть оплату",
    total: "Всего",
    remind: "Отправить напоминание",
    remindName: "Отправить напоминание об оплате: {name}",
    sentToday: "Напоминание отправлено сегодня",
    noAccount: "Нет аккаунта для напоминания",
  },
  period: {
    title: "Итоги за период",
    label: "Период",
    presets: {
      this_month: "Этот месяц",
      last_month: "Прошлый месяц",
      this_year: "Этот год",
      custom: "Выбрать даты",
    },
    from: "С",
    to: "По",
    empty: "За этот период нет начислений и оплат.",
    currency: "Валюта",
    charged: "Начислено",
    received: "Получено",
    export: "Экспортировать оплаты в CSV",
    columns: {
      paidOn: "Дата",
      student: "Ученик",
      amount: "Сумма",
      currency: "Валюта",
      method: "Способ оплаты",
      comment: "Комментарий",
    },
  },
  balance: {
    debt: "Долг",
    prepayment: "Предоплата",
    settled: "Баланс",
    withTutor: "Репетитор: {name}",
    empty: "Здесь появится ваш баланс с каждым репетитором.",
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
    [PaymentErrorCode.NotFound]: "Этой оплаты больше нет. Обновите страницу.",
    [PaymentErrorCode.LessonNotFound]: "Не удалось найти этот урок.",
    [ReminderErrorCode.NoDebt]: "У этого ученика больше нет долга",
    [ReminderErrorCode.NoAccount]: "Ученик не подключён к аккаунту, поэтому напоминание некуда отправить",
    [ReminderErrorCode.AlreadySent]: "Вы уже отправили напоминание сегодня",
  },
};
