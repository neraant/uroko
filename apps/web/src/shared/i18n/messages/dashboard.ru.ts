import type { dashboardEn } from "@/shared/i18n/messages/dashboard.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const dashboardRu: TranslationType<typeof dashboardEn> = {
  page: {
    title: "Главная",
  },
  firstSteps: {
    title: "Первые шаги",
    done: "Готово",
    steps: {
      student: {
        title: "Добавьте ученика",
        description: "Для начала достаточно имени.",
      },
      lesson: {
        title: "Создайте урок",
        description: "Выберите время, и урок появится здесь и в календаре.",
      },
      invitation: {
        title: "Отправьте приглашение",
        description: "Приглашённый ученик увидит уроки и задания и сможет писать вам в чат.",
      },
    },
  },
  student: {
    empty: {
      title: "В пруду тишина",
      description: "Здесь появятся ваш ближайший урок, задания и новые сообщения.",
    },
  },
};
