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
    attached: "Прикреплённые файлы",
    max: "Можно прикрепить не больше {max, number} файлов.",
    unfinished: "Некоторые файлы не загрузились. Повторите загрузку или уберите их.",
  },
  viewer: {
    zoomIn: "Увеличить",
    zoomOut: "Уменьшить",
    download: "Скачать",
    page: "Страница {number, number}",
    pageFailed: "Не удалось показать страницу.",
    failed: "Не удалось открыть файл",
    failedDescription:
      "Проверьте интернет и попробуйте ещё раз. Если не поможет, файл может быть повреждён, защищён паролем или записан в формате, который ваш браузер не поддерживает. Скачайте его и откройте в другой программе.",
    tryAgain: "Попробовать ещё раз",
  },
  usedSpace: {
    total: "Занято места",
    files: "Файлы",
    filesHint: "Всё из чатов, занятий, домашних заданий и с досок, включая то, что присылают ученики.",
    recordings: "Записи",
    recordingsHint: "Записи звонков. Каждая хранится 90 дней.",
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
