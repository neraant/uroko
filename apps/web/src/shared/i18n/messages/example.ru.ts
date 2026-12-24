import { ExampleErrorCode } from "@workspace/contract/example/example.error-code";
import type { exampleEn } from "@/shared/i18n/messages/example.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const exampleRu: TranslationType<typeof exampleEn> = {
  page: {
    title: "Примеры",
    description: "Ваши примеры видите только вы.",
  },
  fields: {
    title: "Название",
    newTitle: "Новое название",
  },
  create: {
    submit: "Создать",
  },
  rename: {
    open: "Переименовать",
    submit: "Сохранить",
    cancel: "Отмена",
  },
  list: {
    empty: "Примеров пока нет. Создайте первый.",
    loadMore: "Показать ещё",
    retry: "Попробовать ещё раз",
  },
  errors: {
    [ExampleErrorCode.NotFound]: "Этого примера больше нет",
    [ExampleErrorCode.TitleTaken]: "Такое название уже есть",
  },
};
