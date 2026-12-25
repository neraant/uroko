import type { callEn } from "@/shared/i18n/messages/call.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const callRu: TranslationType<typeof callEn> = {
  page: {
    title: "Звонок",
  },
  lesson: {
    title: "Звонок",
    empty: "Отсюда вы будете подключаться к звонку.",
  },
};
