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
    files: "Файлы",
    filesMax: "Можно прикрепить не больше {max, number} файлов.",
    removeFile: "Убрать {name}",
    links: "Ссылки",
    link: "Ссылка {number, number}",
    addLink: "Добавить ссылку",
    removeLink: "Убрать ссылку {number, number}",
    group: "Группа",
    groupHint: "Выбор группы добавит всех её учеников. Уберите тех, кому задание не нужно.",
    students: "Ученики",
    lesson: "Урок",
    lessonPlaceholder: "Найти урок",
    studentsPlaceholder: "Найти ученика",
    dueDate: "Срок сдачи",
    dueTime: "Время",
    assign: "Выдать",
    saveDraft: "Сохранить черновик",
    save: "Сохранить",
    cancel: "Отмена",
  },
  status: {
    assigned: "Задано",
    submitted: "Сдано",
    needs_changes: "Нужны исправления",
    accepted: "Принято",
    late: "С опозданием",
  },
  mine: {
    from: "Репетитор: {name}",
    changed: "Репетитор изменил задание {date}",
  },
  card: {
    title: "Задание",
    view: {
      assigned: "Выдано",
      draft: "Черновик",
      template: "В библиотеке",
    },
    files: "Файлы",
    links: "Ссылки",
    students: "Ученики",
    lesson: "Урок {date}",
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
    [HomeworkErrorCode.HasSubmissions]:
      "Ученик уже сдал работу, поэтому удалить задание или убрать этого ученика нельзя.",
    [HomeworkErrorCode.NoStudents]: "Выберите хотя бы одного ученика.",
    [HomeworkErrorCode.StudentUnavailable]:
      "Кто-то из учеников уже не в группе или в архиве. Уберите его и попробуйте снова.",
    [HomeworkErrorCode.LessonUnavailable]: "Этого урока больше нет.",
    [HomeworkErrorCode.DueInPast]: "Этот срок уже прошёл. Выберите более поздний.",
  },
  lesson: {
    title: "Домашнее задание",
    empty: "Здесь появятся задания к этому уроку.",
    create: "Новое задание",
  },
};
