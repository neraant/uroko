import { FileErrorCode } from "@workspace/contract/file/file.error-code";
import type { fileEn } from "@/shared/i18n/messages/file.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const fileRu: TranslationType<typeof fileEn> = {
  upload: {
    title: "Выберите файлы или перетащите их сюда",
    hint: "Изображения, PDF, документы, аудио, видео и архивы, до 50 МБ каждый",
    list: "Файлы",
    progress: "Загружается {name}",
    ready: "Загружен",
    retry: "Повторить",
    remove: "Убрать {name}",
  },
  devUpload: {
    title: "Локальная загрузка",
    description: "Проверка загрузки. Файл, который ни к чему не прикреплён, удаляется через день.",
  },
  errors: {
    [FileErrorCode.NotFound]: "Этого файла больше нет, или у вас нет к нему доступа.",
    [FileErrorCode.Empty]: "Этот файл пустой. Выберите другой.",
    [FileErrorCode.TooLarge]: "Файл слишком большой. Можно загружать файлы до 50 МБ.",
    [FileErrorCode.TypeNotSupported]:
      "Такие файлы не поддерживаются. Подойдут изображение, PDF, документ, аудио, видео или ZIP-архив.",
    [FileErrorCode.UploadFailed]: "Файл загрузился не полностью. Попробуйте ещё раз.",
  },
};
