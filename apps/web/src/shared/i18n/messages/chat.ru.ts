import { ChatErrorCode } from "@workspace/contract/chat/chat.error-code";
import type { chatEn } from "@/shared/i18n/messages/chat.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const chatRu: TranslationType<typeof chatEn> = {
  list: {
    title: "Чаты",
    group: "Группа",
    you: "Вы: {text}",
    noMessages: "Сообщений пока нет",
    unread:
      "{count, plural, one {# непрочитанное сообщение} few {# непрочитанных сообщения} many {# непрочитанных сообщений} other {# непрочитанного сообщения}}",
    empty: {
      title: "Молчим как рыбы",
      description: "Здесь появятся ваши переписки.",
    },
  },
  unread: {
    tutor: "Репетитор: {name}",
    title: "Непрочитанные сообщения",
    empty: "Всё прочитано.",
    more: "И ещё {count, plural, one {# чат} few {# чата} many {# чатов} other {# чата}}.",
    openChats: "Открыть чаты",
  },
  card: {
    title: "Чат",
    back: "Назад к чатам",
  },
  room: {
    messages: "Сообщения",
    materials: "Материалы",
    showEarlier: "Показать предыдущие сообщения",
    empty: "Сообщений пока нет. Напишите первое.",
    readOnly: "Этот чат можно только читать: репетитор перенёс вас в архив.",
  },
  composer: {
    label: "Сообщение",
    placeholder: "Напишите сообщение",
    send: "Отправить",
    attach: "Прикрепить файлы",
    empty: "Напишите сообщение или прикрепите файл.",
    filesMax: "К одному сообщению можно прикрепить не больше {max, number} файлов.",
    filesNotReady: "Дождитесь загрузки файлов и уберите те, что не загрузились.",
  },
  materials: {
    list: "Файлы и ссылки",
    you: "Вы",
    showEarlier: "Показать предыдущие материалы",
    empty: {
      title: "Материалов пока нет",
      description: "Здесь появятся файлы и ссылки из этого чата.",
    },
  },
  message: {
    administrator: "Администратор",
    deletedUser: "Удалённый пользователь",
    files: "Прикреплённые файлы",
    sent: "Отправлено",
    read: "Прочитано",
    sending: "Отправляется",
    notSent: "Не отправлено",
    sendAgain: "Отправить ещё раз",
    discard: "Удалить",
  },
  errors: {
    [ChatErrorCode.NotFound]: "Этого чата нет, или у вас больше нет к нему доступа.",
    [ChatErrorCode.ReadOnly]: "Этот чат можно только читать: репетитор перенёс вас в архив.",
    [ChatErrorCode.MessageIdTaken]: "Не удалось сохранить это сообщение. Удалите его и напишите заново.",
  },
  lesson: {
    title: "Чат",
    empty: "Чат откроется здесь, когда ученик зарегистрируется в Uroko.",
    backToChat: "Назад к чату",
  },
};
