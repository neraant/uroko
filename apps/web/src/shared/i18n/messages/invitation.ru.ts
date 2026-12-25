import { InvitationErrorCode } from "@workspace/contract/invitation/invitation.error-code";
import type { invitationEn } from "@/shared/i18n/messages/invitation.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const invitationRu: TranslationType<typeof invitationEn> = {
  page: {
    title: "Приглашение",
    heading: "{tutorName} приглашает вас в Uroko",
    signUp: "Создайте аккаунт, и вы увидите свои уроки, домашние задания и оплаты.",
    accept: "Примите приглашение, и вы увидите уроки, домашние задания и оплаты с этим репетитором.",
    signedInAs: "Вы вошли с адресом {email}.",
    submit: "Принять приглашение",
    accepted: "Вы подключены к репетитору: {tutorName}",
    otherAccount: "Войти с другим аккаунтом",
    wrongRole: {
      title: "Нужен аккаунт ученика",
      description: "Вы вошли с адресом {email}, и это не аккаунт ученика. Выйдите и создайте его с другой почтой.",
      action: "Выйти и продолжить",
    },
    invalid: {
      title: "Приглашение не действует",
      action: "Перейти в Uroko",
    },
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
    sendAgain: "Отправить ещё раз",
    sentAgain: "Новое приглашение отправлено. Старая ссылка больше не работает.",
    replaceHint: "В письме будет новая ссылка, а текущая перестанет работать.",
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
      "Слишком много писем с приглашениями за день. Скопируйте ссылку и отправьте её сами.",
    [InvitationErrorCode.AlreadyConnected]: "Этот ученик уже подключён.",
    [InvitationErrorCode.AnotherCard]: "Ваш аккаунт уже подключён к этому репетитору.",
    [InvitationErrorCode.TooManySignUps]: "Слишком много попыток по этому приглашению. Попробуйте через час.",
    [InvitationErrorCode.StudentAccountRequired]: "Принять приглашение можно только с аккаунта ученика.",
  },
};
