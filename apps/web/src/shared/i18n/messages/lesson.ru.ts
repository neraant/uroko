import type { lessonEn } from "@/shared/i18n/messages/lesson.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const lessonRu: TranslationType<typeof lessonEn> = {
  calendar: {
    title: "Календарь",
    empty: {
      title: "Уроков пока не видно",
      description: "Запланированные уроки приплывут сюда.",
    },
  },
  card: {
    title: "Урок",
  },
};
