import type { notificationEn } from "@/shared/i18n/messages/notification.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const notificationRu: TranslationType<typeof notificationEn> = {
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
