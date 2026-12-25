import type { fileEn } from "@/shared/i18n/messages/file.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const fileRu: TranslationType<typeof fileEn> = {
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
  devFiles: {
    title: "Примеры файлов",
    description: "Файлы всех видов открываются так же, как в приложении.",
  },
};
