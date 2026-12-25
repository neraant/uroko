import { StudentErrorCode } from "@workspace/contract/student/student.error-code";
import type { studentEn } from "@/shared/i18n/messages/student.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const studentRu: TranslationType<typeof studentEn> = {
  list: {
    title: "Ученики",
    empty: {
      title: "Учеников пока нет",
      description: "Рыбке одиноко. У каждого ученика будет карточка с уроками, заданиями и оплатой.",
      action: "Добавить первого ученика",
    },
    emptyArchive: "В архиве пусто",
    notFound: {
      title: "Никого не нашлось",
      description: "Попробуйте другое имя или сбросьте фильтры.",
      reset: "Сбросить фильтры",
    },
    noSubject: "Предмет не указан",
    nextLesson: "Следующий урок",
    debt: "Долг",
    loadMore: "Показать ещё",
    retry: "Попробовать снова",
  },
  filters: {
    search: "Поиск по имени",
    subject: "Предмет",
    anySubject: "Все предметы",
    status: "Статус",
    active: "Активные",
    archived: "В архиве",
  },
  create: {
    open: "Добавить ученика",
    title: "Новый ученик",
    description: "Достаточно имени, остальное можно добавить позже.",
    submit: "Добавить",
  },
  edit: {
    open: "Изменить",
    title: "Данные ученика",
    submit: "Сохранить",
  },
  form: {
    name: "Имя",
    subject: "Предмет",
    level: "Уровень",
    goal: "Цель обучения",
    lessonPrice: "Цена урока",
    currency: "Валюта",
    contacts: "Контакты ученика",
    email: "Email",
    phone: "Телефон",
    payer: "Родитель или плательщик",
    payerDescription: "Заполните, если за уроки платит кто-то другой.",
    payerName: "Имя плательщика",
    payerEmail: "Email плательщика",
    payerPhone: "Телефон плательщика",
    cancel: "Отмена",
  },
  card: {
    title: "Ученик",
    about: "Об ученике",
    email: "Email",
    phone: "Телефон",
    lessonPrice: "Цена урока",
    goal: "Цель обучения",
    payer: "Родитель или плательщик",
    payerName: "Имя",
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
    },
  },
  notes: {
    private: "Ученик не видит эти заметки",
    label: "Заметки об ученике",
    placeholder: "Что повторить, что нравится, что запланировать",
    submit: "Сохранить",
    saved: "Заметки сохранены",
  },
  errors: {
    [StudentErrorCode.NotFound]: "Не удалось найти этого ученика",
  },
};
