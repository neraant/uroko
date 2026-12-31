import { ProfileErrorCode } from "@workspace/contract/profile/profile.error-code";
import type { profileEn } from "@/shared/i18n/messages/profile.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const profileRu: TranslationType<typeof profileEn> = {
  fields: {
    name: "Имя",
    language: "Язык",
    timeZone: "Часовой пояс",
    currency: "Валюта",
    lessonDuration: "Длительность урока, минут",
    lessonPrice: "Цена урока",
  },
  placeholders: {
    currency: "Выберите валюту",
  },
  hints: {
    timeZone: "Всё время в Uroko показано в этом часовом поясе.",
    teaching: "Мы подставим эти значения, когда вы создадите новый урок. В каждом уроке их можно изменить.",
    lessonDuration: "От {min, number} до {max, number} минут",
    lessonPrice: "За одного ученика. Оставьте поле пустым, если обычной цены нет.",
  },
  save: "Сохранить",
  saved: "Сохранено",
  timeZoneBanner: {
    title: "Ваше устройство в другом часовом поясе",
    description: "Uroko показывает время по поясу {saved}, а на устройстве установлен {browser}.",
    switch: "Перейти на время устройства",
    keep: "Оставить как есть",
  },
  deletion: {
    title: "Удаление аккаунта",
    description: "Сначала мы покажем, что будет потеряно. Потом пришлём письмо со ссылкой для подтверждения.",
    open: "Удалить аккаунт",
    intro: {
      tutor: "Всё в вашем аккаунте будет удалено навсегда. Ваши ученики тоже потеряют к этому доступ:",
      student: "Ваш аккаунт будет удалён навсегда. Вам больше не будут доступны:",
      admin: "Ваш аккаунт будет удалён навсегда.",
    },
    empty: {
      tutor: "Ваш аккаунт будет удалён навсегда. В нём пока нет учеников, уроков и файлов.",
      student: "Ваш аккаунт будет удалён навсегда. К нему не подключён ни один репетитор.",
    },
    losses: {
      students:
        "{count, plural, one {# ученик с карточкой и заметками} few {# ученика с карточками и заметками} many {# учеников с карточками и заметками} other {# ученика с карточками и заметками}}",
      groups: "{count, plural, one {# группа} few {# группы} many {# групп} other {# группы}}",
      tutors:
        "{count, plural, one {# репетитор и чат с ним} few {# репетитора и чаты с ними} many {# репетиторов и чаты с ними} other {# репетитора и чаты с ними}}",
      lessons: "{count, plural, one {# урок} few {# урока} many {# уроков} other {# урока}}",
      homework:
        "{count, plural, one {# домашнее задание} few {# домашних задания} many {# домашних заданий} other {# домашнего задания}}",
      boards: "{count, plural, one {# доска} few {# доски} many {# досок} other {# доски}}",
      messages:
        "{count, plural, one {# сообщение в чатах} few {# сообщения в чатах} many {# сообщений в чатах} other {# сообщения в чатах}}",
      files: "{count, plural, one {# файл} few {# файла} many {# файлов} other {# файла}}",
      payments: "{count, plural, one {# оплата} few {# оплаты} many {# оплат} other {# оплаты}}",
    },
    kept: "У репетиторов останутся ваша карточка, учёт оплат и сданные домашние задания. Ваши сообщения будут подписаны «Удалённый пользователь».",
    cancel: "Отмена",
    send: "Прислать ссылку",
    sent: {
      title: "Проверьте почту",
      description:
        "Мы отправили ссылку для подтверждения удаления. Она сработает один раз в течение 1 часа. Пока ничего не удалено.",
      close: "Закрыть",
    },
    confirm: {
      title: "Удалить аккаунт?",
      warning: "Это нельзя отменить.",
      submit: "Удалить навсегда",
      keep: "Оставить аккаунт",
    },
    invalidLink: {
      title: "Ссылка больше не работает",
      description:
        "Она срабатывает один раз в течение 1 часа и только в том аккаунте, который её запросил. Вы можете запросить новую.",
      action: "К настройкам аккаунта",
    },
  },
  errors: {
    [ProfileErrorCode.DeletionLinkInvalid]: "Ссылка больше не работает. Запросите новую.",
    [ProfileErrorCode.DeletionNotOwnAccount]: "Удалить этот аккаунт может только его владелец.",
    [ProfileErrorCode.DeletionTooManyEmails]:
      "Мы уже отправили несколько ссылок. Проверьте почту или попробуйте через час.",
    [ProfileErrorCode.LastAdmin]: "Вы единственный администратор, поэтому этот аккаунт нельзя удалить.",
  },
};
