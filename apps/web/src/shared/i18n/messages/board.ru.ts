import type { boardEn } from "@/shared/i18n/messages/board.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const boardRu: TranslationType<typeof boardEn> = {
  library: {
    title: "Доски",
    empty: {
      title: "Досок пока нет",
      description: "Здесь будут храниться доски, которые вы подготовите к урокам.",
    },
  },
  card: {
    title: "Доска",
  },
  lesson: {
    title: "Доски",
    empty: "Здесь появятся доски этого урока.",
  },
};
