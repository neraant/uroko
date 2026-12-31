import { AuthErrorCode } from "@workspace/contract/auth/auth.error-code";
import type { authEn } from "@/shared/i18n/messages/auth.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const authRu: TranslationType<typeof authEn> = {
  signIn: {
    title: "Вход",
    description: "Рады видеть вас снова! Введите email и пароль.",
    submit: "Войти",
    noAccount: "Ещё нет аккаунта?",
    signUpLink: "Зарегистрироваться",
    forgotPasswordLink: "Забыли пароль?",
    confirmed: "Почта подтверждена. Теперь войдите.",
    passwordChanged: "Пароль изменён. Войдите с новым паролем.",
    accountDeleted: "Ваш аккаунт удалён. Спасибо, что были с нами.",
    linkExpired: {
      title: "Ссылка больше не работает",
      description: "Войдите с паролем. Если почта ещё не подтверждена, мы пришлём новую ссылку.",
    },
  },
  signUp: {
    title: "Регистрация",
    description: "Создайте аккаунт с email и паролем.",
    submit: "Зарегистрироваться",
    hasAccount: "Уже есть аккаунт?",
    signInLink: "Войти",
  },
  google: {
    or: "или",
    submit: "Продолжить с Google",
  },
  checkEmail: {
    title: "Проверьте почту",
    confirm:
      "Мы отправили ссылку на {email}. Откройте её, чтобы подтвердить адрес, и войдите. Ссылка работает 24 часа.",
    reset:
      "Если у {email} есть аккаунт, мы отправили туда ссылку для нового пароля. Она сработает один раз в течение 1 часа.",
    hint: "Письма нет уже несколько минут? Проверьте папку «Спам» и сам адрес.",
    signUpHint:
      "Письма нет уже несколько минут? Проверьте папку «Спам» и сам адрес. Если у вас уже есть аккаунт, просто войдите.",
    sendAgain: "Отправить ещё раз",
    sentAgain: "Мы отправили письмо ещё раз",
    changeEmail: "Указать другой email",
  },
  forgotPassword: {
    title: "Забыли пароль?",
    description: "Введите email, и мы пришлём ссылку, чтобы придумать новый.",
    submit: "Отправить ссылку",
    signInLink: "Вернуться ко входу",
  },
  resetPassword: {
    title: "Новый пароль",
    description: "Придумайте новый пароль. Мы завершим сеансы на всех ваших устройствах.",
    submit: "Сохранить пароль",
    invalidLink: {
      title: "Ссылка больше не работает",
      description: "Она срабатывает один раз в течение 1 часа. Запросите новую, это займёт минуту.",
      action: "Получить новую ссылку",
    },
  },
  devices: {
    title: "Ваши устройства",
    description: "Потеряли телефон или входили с чужого компьютера? Выйдите везде, в том числе на этом устройстве.",
    signOut: "Выйти на всех устройствах",
    confirm: {
      title: "Выйти на всех устройствах?",
      description: "На каждом из них понадобится войти снова.",
      cancel: "Отмена",
      submit: "Выйти везде",
    },
  },
  fields: {
    name: "Имя",
    email: "Email",
    password: "Пароль",
    newPassword: "Новый пароль",
  },
  errors: {
    INVALID_EMAIL_OR_PASSWORD: "Неверный email или пароль.",
    INVALID_TOKEN: "Ссылка больше не работает. Запросите новую.",
    [AuthErrorCode.GoogleEmailNotVerified]:
      "Google не подтвердил этот email. Подтвердите его в аккаунте Google или войдите с паролем.",
    [AuthErrorCode.GoogleNotForAdmin]: "Администратор входит только с email и паролем.",
    account_not_linked: "Google не подтвердил этот email. Войдите с паролем.",
    access_denied: "Вы отменили вход через Google. Попробуйте ещё раз или войдите с email.",
    state_mismatch: "Вход через Google занял слишком много времени. Попробуйте ещё раз.",
    invalid_code: "Google не ответил. Попробуйте ещё раз или войдите с email.",
  },
};
