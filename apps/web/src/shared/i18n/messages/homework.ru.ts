import { HomeworkErrorCode } from "@workspace/contract/homework/homework.error-code";
import type { homeworkEn } from "@/shared/i18n/messages/homework.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const homeworkRu: TranslationType<typeof homeworkEn> = {
  tabs: {
    assignments: "Задания",
    drafts: "Черновики",
    library: "Библиотека",
    review: "На проверку",
  },
  list: {
    title: "Домашние задания",
    create: "Новое задание",
    loadMore: "Показать ещё",
    retry: "Повторить",
    due: "Срок: {date}",
    created: "Создано {date}",
    submitted: "Сдано: {done, number} из {total, number}",
    empty: {
      title: "Заданий пока нет",
      description: "Редкая минута покоя. Задания появятся здесь.",
    },
  },
  drafts: {
    title: "Черновики заданий",
    empty: {
      title: "Черновиков нет",
      description: "Здесь ждут задания, которые вы начали, но ещё не выдали. Ученики их не видят.",
    },
  },
  library: {
    title: "Библиотека заданий",
    empty: {
      title: "Библиотека пуста",
      description: "Откройте любое задание и сохраните его в библиотеку, чтобы выдать ещё раз.",
    },
  },
  review: {
    title: "Задания на проверку",
    empty: {
      title: "Проверять нечего",
      description: "Сданные работы встанут здесь в очередь, самые давние — первыми.",
    },
  },
  form: {
    newTitle: "Новое задание",
    editTitle: "Изменить задание",
    title: "Название",
    description: "Описание",
    links: "Ссылки",
    link: "Ссылка {number, number}",
    addLink: "Добавить ссылку",
    removeLink: "Убрать ссылку {number, number}",
    saveDraft: "Сохранить черновик",
    save: "Сохранить",
    cancel: "Отмена",
  },
  card: {
    title: "Задание",
    view: {
      assigned: "Выдано",
      draft: "Черновик",
      template: "В библиотеке",
    },
    links: "Ссылки",
    edit: "Изменить",
    use: "Использовать",
    saveToLibrary: "Сохранить в библиотеку",
    savedToLibrary: "Сохранено в библиотеку",
    delete: {
      open: "Удалить",
      title: "Удалить это задание?",
      description: "Отменить удаление нельзя.",
      confirm: "Удалить",
      cancel: "Отмена",
    },
  },
  errors: {
    [HomeworkErrorCode.NotFound]: "Этого задания больше нет.",
    [HomeworkErrorCode.HasSubmissions]: "Ученик уже сдал работу, поэтому удалить задание нельзя.",
  },
};
