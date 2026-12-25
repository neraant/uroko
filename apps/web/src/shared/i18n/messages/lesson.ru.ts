import { LessonErrorCode } from "@workspace/contract/lesson/lesson.error-code";
import type { lessonEn } from "@/shared/i18n/messages/lesson.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const lessonRu: TranslationType<typeof lessonEn> = {
  calendar: {
    title: "Календарь",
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
    [LessonErrorCode.NotFound]: "Мы не нашли этот урок",
    [LessonErrorCode.AudienceNotFound]: "Этого ученика или группы больше нет",
    [LessonErrorCode.StudentArchived]: "Этот ученик в архиве. Верните его, чтобы планировать уроки.",
    [LessonErrorCode.GroupTooLarge]:
      "В звонке Uroko помещается до 9 учеников. Выберите Google Meet или личную встречу.",
    [LessonErrorCode.GroupEmpty]: "В этой группе пока никого нет. Сначала добавьте учеников.",
  },
};
