import type { lessonEn } from "@/shared/i18n/messages/lesson.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const lessonRu: TranslationType<typeof lessonEn> = {
  calendar: {
    title: "Календарь",
    today: "Сегодня",
    previous: "Назад",
    next: "Вперёд",
    view: "Вид календаря",
    views: {
      day: "День",
      week: "Неделя",
      month: "Месяц",
      list: "Список",
    },
    empty: {
      title: "Уроков пока не видно",
      description: "Запланированные уроки приплывут сюда.",
    },
  },
  card: {
    title: "Урок",
  },
};
