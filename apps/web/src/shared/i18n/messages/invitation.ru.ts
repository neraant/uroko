import { InvitationErrorCode } from "@workspace/contract/invitation/invitation.error-code";
import type { invitationEn } from "@/shared/i18n/messages/invitation.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const invitationRu: TranslationType<typeof invitationEn> = {
  page: {
    title: "Приглашение",
  },
  access: {
    title: "Доступ к Uroko",
    state: {
      notInvited: "Не приглашён",
      invited: "Приглашён",
      connected: "Подключён",
    },
    reason: {
      never: "Пригласите ученика, и он увидит свои уроки, домашние задания и оплаты.",
      expired: "Срок последнего приглашения истёк. Отправьте новое.",
      disconnected: "Ученик отключён и ничего не видит. Пригласите его, чтобы снова открыть доступ.",
    },
    sentTo: "Приглашение отправлено на {email}. Оно действует до {date}.",
    linkOnly: "Отправьте эту ссылку ученику сами. Она сработает один раз и действует до {date}.",
    connectedAs: "Ученик входит с адресом {email}.",
    email: "Почта ученика",
    send: "Отправить приглашение",
    sendAgain: "Отправить новое приглашение",
    sendAgainHint: "Текущая ссылка перестанет работать.",
    createLink: "Получить ссылку",
    link: "Ссылка-приглашение",
    copy: "Скопировать ссылку",
    copied: "Ссылка скопирована",
    copyFailed: "Не удалось скопировать. Выделите ссылку и скопируйте её сами.",
    revoke: "Отменить приглашение",
    disconnect: "Отключить",
    disconnectTitle: "Отключить ученика?",
    disconnectDescription:
      "Он сразу потеряет доступ к урокам, домашним заданиям, чатам и файлам. Карточка и вся история останутся у вас.",
    keep: "Не отключать",
  },
  errors: {
    [InvitationErrorCode.NotFound]: "Такого приглашения нет. Проверьте, что вы открыли ссылку целиком.",
    [InvitationErrorCode.StudentNotFound]: "Мы не нашли этого ученика.",
    [InvitationErrorCode.Expired]: "Срок приглашения истёк. Попросите у репетитора новое.",
    [InvitationErrorCode.Closed]: "Это приглашение уже использовано или отменено. Попросите у репетитора новое.",
    [InvitationErrorCode.TooManyEmails]:
      "Вы отправили этому ученику 5 писем за день. Скопируйте ссылку и отправьте её сами.",
    [InvitationErrorCode.AlreadyConnected]: "Этот ученик уже подключён.",
    [InvitationErrorCode.AnotherCard]: "Ваш аккаунт уже подключён к этому репетитору.",
    [InvitationErrorCode.StudentAccountRequired]: "Принять приглашение можно только с аккаунта ученика.",
  },
};
