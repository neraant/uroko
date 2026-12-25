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
  card: {
    title: "Чат",
    back: "Назад к чатам",
  },
  room: {
    messages: "Сообщения",
    showEarlier: "Показать предыдущие сообщения",
    empty: "Сообщений пока нет. Напишите первое.",
    readOnly: "Этот чат можно только читать: репетитор перенёс вас в архив.",
  },
  composer: {
    label: "Сообщение",
    placeholder: "Напишите сообщение",
    send: "Отправить",
  },
  message: {
    administrator: "Администратор",
    deletedUser: "Удалённый пользователь",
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
    empty: "Здесь появится переписка с участниками.",
  },
};
