import type { dashboardEn } from "@/shared/i18n/messages/dashboard.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const dashboardRu: TranslationType<typeof dashboardEn> = {
  page: {
    title: "Главная",
  },
  tutor: {
    empty: {
      title: "В пруду тишина",
      description: "Здесь появятся уроки, задания и сообщения, которые ждут вас сегодня.",
    },
  },
  student: {
    empty: {
      title: "В пруду тишина",
      description: "Здесь появятся ваш ближайший урок, задания и новые сообщения.",
    },
  },
};
