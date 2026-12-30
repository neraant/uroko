import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import type { boardEn } from "@/shared/i18n/messages/board.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const boardRu: TranslationType<typeof boardEn> = {
  library: {
    title: "Доски",
    empty: {
      title: "Досок пока нет",
      description: "Здесь будут храниться доски, которые вы подготовите к урокам.",
    },
  },
  card: {
    title: "Доска",
    notSaved: "То, что вы добавили после этого, не сохранено.",
    reload: "Открыть сохранённую версию",
  },
  status: {
    saved: "Сохранено",
    saving: "Сохраняем…",
    offline: "Нет связи. Продолжайте рисовать, сохраним позже",
    rejected: "Не сохранено",
  },
  tool: {
    stickyNote: "Стикер",
  },
  image: {
    uploads: "Добавляемые изображения",
    notAdded: "Изображение не добавлено.",
  },
  errors: {
    [BoardErrorCode.NotFound]: "Этой доски нет, или она для вас закрыта",
    [BoardErrorCode.DrawingForbidden]: "Рисовать на этой доске сейчас нельзя",
    [BoardErrorCode.ChangeInvalid]: "Не удалось сохранить изменение. Обновите страницу",
    [BoardErrorCode.ChangeTooLarge]: "Изменение слишком большое. Добавляйте меньше за один раз",
    [BoardErrorCode.Full]: "На доске закончилось место. Продолжите на новой",
    [BoardErrorCode.TooManyImages]: "На доске слишком много изображений. Продолжите на новой",
    [BoardErrorCode.ImageNotSupported]: "Не удалось открыть изображение. Выберите файл JPEG, PNG, GIF или WebP",
  },
  lesson: {
    title: "Доски",
    empty: "Здесь появятся доски этого урока.",
  },
};
