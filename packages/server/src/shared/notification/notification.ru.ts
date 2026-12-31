import type { NotificationTextsType } from "#src/shared/notification/notification.en";

const UNREAD_MESSAGES: Record<Intl.LDMLPluralRule, string> = {
  zero: "непрочитанных сообщений",
  one: "непрочитанное сообщение",
  two: "непрочитанных сообщения",
  few: "непрочитанных сообщения",
  many: "непрочитанных сообщений",
  other: "непрочитанных сообщения",
};
const pluralRules = new Intl.PluralRules("ru");

export const notificationRu: NotificationTextsType = {
  label: {
    tutor: "Репетитор",
    student: "Ученик",
    group: "Группа",
    topic: "Тема",
    when: "Когда",
    lastLesson: "Последний урок",
    was: "Было",
    now: "Стало",
    proposed: "Предложенное время",
    reason: "Причина",
    comment: "Комментарий",
    dueAt: "Срок сдачи",
    grade: "Оценка",
    amountDue: "К оплате",
    deletedAt: "Будет удалена",
  },
  action: {
    openLesson: "Открыть урок",
    joinLesson: "Войти на урок",
    openCalendar: "Открыть календарь",
    openRequest: "Открыть запрос",
    openHomework: "Открыть задание",
    openWork: "Открыть работу",
    openPayments: "Открыть оплату",
    openChat: "Открыть чат",
    openChats: "Открыть чаты",
    openRecording: "Открыть запись",
  },
  lessonReminder: {
    title: { 1: "Урок через 1 час", 24: "Урок через 24 часа" },
    joining: {
      tutor: "Ученики смогут войти за 10 минут до начала.",
      student: "Войти можно за 10 минут до начала.",
    },
  },
  lessonCreated: {
    title: "Новый урок",
    seriesTitle: "Новые регулярные уроки",
    series: {
      1: "Уроки повторяются каждую неделю. Первые из них:",
      2: "Уроки повторяются раз в две недели. Первые из них:",
    },
  },
  lessonRescheduled: {
    title: "Урок перенесён",
    seriesTitle: "Уроки перенесены",
    series: "Следующие уроки тоже изменились. Новое расписание смотрите в календаре.",
  },
  lessonCancelled: {
    title: "Урок отменён",
    seriesTitle: "Уроки отменены",
    series: "Следующие уроки этой серии тоже отменены.",
  },
  rescheduleRequested: {
    title: "Запрос на перенос",
    text: "Урок не изменится, пока вы не примете запрос.",
  },
  rescheduleAnswered: {
    title: { accepted: "Перенос урока согласован", declined: "Перенос урока отклонён" },
    declined: "Урок пройдёт в прежнее время.",
  },
  homeworkAssigned: { title: "Новое задание" },
  homeworkDueSoon: { title: "Скоро срок сдачи", text: "Сдайте работу до этого времени." },
  homeworkSubmitted: { title: "Работа сдана", late: "Работа сдана позже срока." },
  homeworkReviewed: {
    title: { accepted: "Задание принято", needs_changes: "Задание нужно доработать" },
    needsChanges: "Посмотрите, что исправить, и сдайте задание ещё раз.",
  },
  paymentReminder: {
    title: "Напоминание об оплате",
    text: "Репетитор напоминает о неоплаченной сумме.",
    alreadyPaid: "Уже оплатили? Сообщите об этом репетитору.",
  },
  chatUnread: {
    title: (count) => `${count} ${UNREAD_MESSAGES[pluralRules.select(count)]}`,
  },
  recordingChanged: {
    title: {
      ready: "Запись готова",
      failed: "Не удалось сохранить запись",
      expiring: "Запись скоро будет удалена",
    },
    incomplete: "Запись неполная: часть урока не сохранилась.",
    failed: "Мы не смогли сохранить запись этого урока.",
    expiring: "Скачайте запись, если хотите её сохранить.",
  },
  emailNote: "Такие письма можно отключить в Uroko: «Настройки», раздел «Уведомления».",
};
