import type { homeworkEn } from "@/shared/i18n/messages/homework.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const homeworkRu: TranslationType<typeof homeworkEn> = {
  tabs: {
    assignments: "Задания",
    review: "На проверку",
  },
  list: {
    title: "Домашние задания",
    empty: {
      title: "Заданий пока нет",
      description: "Редкая минута покоя. Задания появятся здесь.",
    },
  },
  review: {
    title: "Задания на проверку",
    empty: {
      title: "Проверять нечего",
      description: "Сданные работы встанут здесь в очередь, самые давние — первыми.",
    },
  },
  card: {
    title: "Задание",
  },
  lesson: {
    title: "Домашнее задание",
    empty: "Здесь появятся задания к этому уроку.",
  },
};
