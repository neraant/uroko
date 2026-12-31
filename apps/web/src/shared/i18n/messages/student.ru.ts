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
    group: "Группа",
    anyGroup: "Все группы",
    status: "Статус",
    active: "Активные",
    archived: "В архиве",
    balance: "Баланс",
    anyBalance: "Любой баланс",
    debt: "Есть долг",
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
  archive: {
    open: "В архив",
    title: "Перенести в архив: {name}?",
    description:
      "Ученик исчезнет из списка активных. История и долг сохранятся, а вернуть ученика можно в любой момент.",
    cancelLessons:
      "Отменить {count, plural, one {# предстоящий урок} few {# предстоящих урока} other {# предстоящих уроков}}",
    cancelHint: "Без начисления оплаты. Иначе уроки останутся в расписании.",
    groupHint: "Без начисления оплаты. Для остальных групповые уроки состоятся. Иначе всё останется в расписании.",
    back: "Назад",
    submit: "Перенести в архив",
    bannerTitle: "В архиве с {date}",
    bannerDescription:
      "Верните ученика, чтобы планировать уроки и выдавать задания. Отменённые уроки останутся отменёнными.",
    restore: "Вернуть из архива",
    restored: "Ученик снова активен",
    callFull:
      "У группы ученика запланированы звонки в Uroko, а в звонке помещается до 9 учеников. Сначала освободите место в группе.",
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
    [StudentErrorCode.CurrencyLocked]: "Валюту уже нельзя изменить: у ученика есть начисления или оплаты",
  },
};
