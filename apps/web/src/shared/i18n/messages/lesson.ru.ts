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
  card: {
    title: "Урок",
    participants: "Участники",
    price: "Цена",
    leftGroup: "Вы больше не в этой группе, поэтому её материалы закрыты.",
  },
  create: {
    title: "Новый урок",
    date: "Дата",
    time: "Начало",
    duration: "Длительность, минут",
    price: "Цена",
    pricePerStudent: "Цена для одного ученика",
    personalPrices: "Если у участника личная цена, она сохранится.",
    format: "Где пройдёт урок",
    formats: {
      uroko: "Звонок в Uroko",
      meet: "Google Meet",
      in_person: "Лично",
    },
    submit: "Создать урок",
    overlap: {
      title: "На это время у вас уже есть планы",
      busy: "Занято",
      hint: "Урок всё равно можно создать.",
    },
  },
  list: {
    upcoming: "Предстоящие",
    past: "Прошедшие",
    empty: {
      upcoming: "Уроков пока не видно",
      past: "Прошедших уроков пока нет",
    },
    loadMore: "Показать ещё",
    retry: "Попробовать ещё раз",
  },
  status: {
    scheduled: "Запланирован",
    completed: "Проведён",
    cancelled: "Отменён",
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
  errors: {
    LESSON_NOT_FOUND: "Мы не нашли этот урок",
    LESSON_AUDIENCE_NOT_FOUND: "Этого ученика или группы больше нет",
    LESSON_STUDENT_ARCHIVED: "Этот ученик в архиве. Верните его, чтобы планировать уроки.",
    LESSON_GROUP_TOO_LARGE: "В звонке Uroko помещается до 9 учеников. Выберите Google Meet или личную встречу.",
    LESSON_GROUP_EMPTY: "В этой группе пока никого нет. Сначала добавьте учеников.",
    LESSON_NOT_SCHEDULED: "Перенести можно только запланированный урок.",
    BUSY_SLOT_NOT_FOUND: "Этой занятости уже нет. Обновите страницу.",
  },
};
