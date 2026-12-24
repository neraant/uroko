import type { commonEn } from "@/shared/i18n/messages/common.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const commonRu: TranslationType<typeof commonEn> = {
  app: {
    title: "Uroko",
    description: "Всё, что нужно репетитору, в одном месте",
  },
  home: {
    title: "Главная",
    description: "Эту страницу видят только те, кто вошёл в аккаунт.",
  },
  language: {
    label: "Язык",
  },
  loading: "Загружаем…",
  validation: {
    required: "Заполните это поле",
    tooShort: "Нужно не меньше {minimum, plural, one {# символа} other {# символов}}",
    tooLong: "Нужно не больше {maximum, plural, one {# символа} other {# символов}}",
    email: "Введите email полностью, например name@example.com",
    invalid: "Проверьте это значение",
  },
  error: {
    title: "Что-то пошло не так",
    generic: "Что-то сломалось на нашей стороне. Попробуйте ещё раз через минуту.",
    tooManyRequests: "Слишком много попыток подряд. Подождите минуту и попробуйте ещё раз.",
    tryAgain: "Попробовать ещё раз",
    goHome: "На главную",
  },
  errors: {
    BAD_REQUEST: "Некоторые данные заполнены неверно. Проверьте их и попробуйте ещё раз.",
    UNAUTHORIZED: "Войдите, чтобы продолжить.",
    FORBIDDEN: "У вас нет доступа.",
    NOT_FOUND: "Мы ничего не нашли. Возможно, это уже удалили.",
    CONFLICT: "Кто-то уже изменил эти данные. Обновите страницу и попробуйте ещё раз.",
    UNPROCESSABLE_CONTENT: "Некоторые данные заполнены неверно. Проверьте их и попробуйте ещё раз.",
    NETWORK_ERROR: "Нет связи. Проверьте интернет и попробуйте ещё раз.",
  },
  notFound: {
    title: "Страница не найдена",
    description: "Возможно, ссылка устарела или страница переехала.",
    goHome: "На главную",
  },
};
