import type { chatEn } from "@/shared/i18n/messages/chat.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const chatRu: TranslationType<typeof chatEn> = {
  list: {
    title: "Чаты",
    empty: {
      title: "Молчим как рыбы",
      description: "Здесь появятся ваши переписки.",
    },
  },
  card: {
    title: "Чат",
  },
  lesson: {
    title: "Чат",
    empty: "Здесь появится переписка с участниками.",
  },
};
