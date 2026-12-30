import { NotificationErrorCode } from "@workspace/contract/notification/notification.error-code";
import { NotificationType } from "@workspace/contract/notification/notification.schema";
import type { notificationEn } from "@/shared/i18n/messages/notification.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const notificationRu: TranslationType<typeof notificationEn> = {
  center: {
    title: "Уведомления",
    open: "{count, plural, =0 {Уведомления} one {Уведомления, # непрочитанное} few {Уведомления, # непрочитанных} many {Уведомления, # непрочитанных} other {Уведомления, # непрочитанных}}",
    markAllRead: "Прочитать все",
    settings: "Настройки писем",
    unread: "Не прочитано",
    loadMore: "Показать ещё",
    retry: "Повторить",
    empty: {
      title: "Пока тихо",
      description: "Здесь появятся новости об уроках, заданиях и оплате.",
    },
  },
  emails: {
    title: "Письма",
    description: "Выберите, о чём вам писать на почту. В уведомлениях Uroko останется всё.",
    security: "Письма о входе и безопасности приходят всегда.",
    none: "Администраторам уведомления не приходят.",
    types: {
      [NotificationType.LessonReminder]: "Напоминания об уроках",
      [NotificationType.LessonChanged]: "Новые, перенесённые и отменённые уроки",
      [NotificationType.HomeworkAssigned]: "Новые домашние задания",
      [NotificationType.HomeworkDueSoon]: "Скоро срок сдачи задания",
      [NotificationType.HomeworkSubmitted]: "Сданные домашние задания",
      [NotificationType.HomeworkReviewed]: "Проверенные домашние задания",
      [NotificationType.PaymentReminder]: "Напоминания об оплате",
      [NotificationType.ChatUnread]: "Непрочитанные сообщения",
    },
  },
  errors: {
    [NotificationErrorCode.NotFound]: "Это уведомление больше недоступно.",
    [NotificationErrorCode.TypeUnavailable]: "Вам не приходят уведомления такого вида.",
  },
  devMail: {
    title: "Локальный почтовый ящик",
    description: "Письма, которые отправило бы приложение.",
    empty: "Писем пока нет",
    addSamples: "Добавить примеры",
    refresh: "Обновить",
    to: "Кому: {email}",
    list: "Письма",
    html: "Письмо",
    text: "Простой текст",
  },
};
