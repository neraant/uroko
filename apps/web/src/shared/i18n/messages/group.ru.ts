import type { groupEn } from "@/shared/i18n/messages/group.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const groupRu: TranslationType<typeof groupEn> = {
  list: {
    title: "Группы",
    empty: {
      title: "Групп пока нет",
      description: "Одна рыбка — ученик, несколько — уже стайка. Ваши группы соберутся здесь.",
    },
  },
  card: {
    title: "Группа",
  },
};
