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
    filter: {
      audience: "Ученик или группа",
      everyone: "Все ученики и группы",
      group: "Группа",
      cancelled: "Отменённые уроки",
    },
    markBusy: "Отметить занятость",
    busy: "Занято",
    cancelled: "отменён",
    empty: {
      title: "Уроков пока не видно",
      description: "Запланированные уроки приплывут сюда.",
    },
  },
  busySlot: {
    createTitle: "Личная занятость",
    editTitle: "Изменить занятость",
    fields: {
      title: "Чем заняты",
      titleHint: "Необязательно. Ученики не видят вашу занятость.",
      startDate: "Начало",
      startTime: "Во сколько",
      endDate: "Конец",
      endTime: "До скольки",
    },
    endBeforeStart: "Конец должен быть позже начала",
    save: "Сохранить",
    delete: "Удалить",
  },
  errors: {
    BUSY_SLOT_NOT_FOUND: "Этой занятости уже нет. Обновите страницу.",
  },
  card: {
    title: "Урок",
  },
  materials: {
    title: "Материалы",
    empty: "Здесь появятся тема и файлы урока.",
  },
  plan: {
    title: "План",
    empty: "Здесь появится план урока.",
  },
  attendance: {
    title: "Посещаемость",
    empty: "После урока здесь будет видно, кто на нём был.",
  },
};
