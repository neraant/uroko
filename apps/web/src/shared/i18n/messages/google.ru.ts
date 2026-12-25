import { GoogleErrorCode } from "@workspace/contract/google/google.error-code";
import { GoogleConnectResult } from "@workspace/contract/google/google.schema";
import type { googleEn } from "@/shared/i18n/messages/google.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const googleRu: TranslationType<typeof googleEn> = {
  connect: {
    title: "Google Календарь",
    description:
      "Уроки появятся в вашем Google Календаре и будут обновляться сами. Изменения, сделанные в Google, на уроки не влияют.",
    submit: "Подключить Google Календарь",
  },
  results: {
    [GoogleConnectResult.Denied]: "Вы не разрешили доступ, поэтому Google Календарь не подключён.",
    [GoogleConnectResult.NotGranted]:
      "Без доступа к календарю Uroko не сможет добавлять уроки. Подключите ещё раз и отметьте разрешения для календаря.",
    [GoogleConnectResult.Failed]: "Не получилось подключить Google Календарь. Попробуйте ещё раз.",
  },
  connection: {
    connected: "Подключён",
    calendar: "Календарь для уроков",
    calendarHint: "Можно выбрать любой календарь, которым вы владеете. Уроки переедут туда за несколько минут.",
    chooseCalendar: "Выберите календарь",
    noCalendar: {
      title: "Выберите другой календарь",
      description: "Календарь для уроков удалён или закрыт для изменений. Уроки не попадают в Google.",
    },
    calendarsFailed: "Google не отвечает, поэтому мы не можем показать ваши календари.",
    retry: "Попробовать ещё раз",
    saved: "Календарь изменён",
  },
  reconnect: {
    title: "Подключите Google Календарь заново",
    description: "Uroko потерял доступ к вашему аккаунту Google. Расписание работает, но уроки не попадают в Google.",
    submit: "Подключить заново",
  },
  disconnect: {
    open: "Отключить",
    title: "Отключить Google Календарь?",
    description:
      "Новые уроки и изменения перестанут появляться в Google. Уже добавленные уроки останутся там, их можно удалить вручную.",
    submit: "Отключить",
    cancel: "Отмена",
  },
  errors: {
    [GoogleErrorCode.NotConnected]: "Google Календарь не подключён. Обновите страницу.",
    [GoogleErrorCode.ReconnectNeeded]: "Uroko потерял доступ к Google. Подключите его заново.",
    [GoogleErrorCode.CalendarNotFound]: "Этот календарь больше недоступен. Выберите другой.",
    [GoogleErrorCode.OnlyOwner]: "Подключить аккаунт Google может только сам репетитор.",
  },
};
