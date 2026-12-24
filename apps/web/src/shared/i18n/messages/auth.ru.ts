import type { authEn } from "@/shared/i18n/messages/auth.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const authRu: TranslationType<typeof authEn> = {
  signIn: {
    title: "Вход",
    description: "Рады видеть вас снова! Введите email и пароль.",
    submit: "Войти",
    noAccount: "Ещё нет аккаунта?",
    signUpLink: "Зарегистрироваться",
  },
  signUp: {
    title: "Регистрация",
    description: "Создайте аккаунт с email и паролем.",
    submit: "Зарегистрироваться",
    hasAccount: "Уже есть аккаунт?",
    signInLink: "Войти",
  },
  forgotPassword: {
    title: "Забыли пароль?",
  },
  resetPassword: {
    title: "Новый пароль",
  },
  fields: {
    name: "Имя",
    email: "Email",
    password: "Пароль",
  },
  errors: {
    INVALID_EMAIL_OR_PASSWORD: "Неверный email или пароль.",
    USER_ALREADY_EXISTS: "Этот email уже зарегистрирован.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Этот email уже зарегистрирован.",
  },
};
