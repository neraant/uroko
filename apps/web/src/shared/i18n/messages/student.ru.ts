import type { studentEn } from "@/shared/i18n/messages/student.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const studentRu: TranslationType<typeof studentEn> = {
  list: {
    title: "Ученики",
    empty: {
      title: "Учеников пока нет",
      description: "Рыбке одиноко. У каждого ученика будет карточка с уроками, заданиями и оплатой.",
    },
  },
  card: {
    title: "Ученик",
    tabs: {
      lessons: "Уроки",
      homework: "Задания",
      payments: "Оплата",
      files: "Файлы",
      notes: "Заметки",
    },
    empty: {
      lessons: "Уроков с этим учеником пока нет",
      homework: "Заданий для этого ученика пока нет",
      payments: "Начислений и оплат пока нет",
      files: "Файлов этого ученика пока нет",
      notes: "Заметок об этом ученике пока нет",
    },
  },
};
