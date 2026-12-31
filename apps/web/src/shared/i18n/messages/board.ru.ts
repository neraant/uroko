import { BoardErrorCode } from "@workspace/contract/board/board.error-code";
import type { boardEn } from "@/shared/i18n/messages/board.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const boardRu: TranslationType<typeof boardEn> = {
  library: {
    title: "Доски",
    boards: "Мои доски",
    changed: "Последнее изменение: {date}",
    actions: "Действия: {name}",
    loadMore: "Показать ещё",
    retry: "Повторить",
    empty: {
      board: {
        title: "Досок пока нет",
        description: "Здесь будут храниться доски, которые вы подготовите к урокам.",
        action: "Создать первую доску",
      },
      template: {
        title: "Шаблонов пока нет",
        description: "Откройте меню доски и сохраните её как шаблон, чтобы создавать по нему новые.",
      },
    },
  },
  templates: {
    title: "Шаблоны",
  },
  form: {
    name: "Название",
    cancel: "Отмена",
  },
  create: {
    open: "Новая доска",
    title: "Новая доска",
    submit: "Создать",
  },
  rename: {
    open: "Переименовать",
    title: "Новое название",
    submit: "Сохранить",
  },
  copy: {
    open: "Создать копию",
    title: "Создать копию",
    name: "{name} (копия)",
    submit: "Создать копию",
    done: "Копия создана",
  },
  saveTemplate: {
    open: "Сохранить как шаблон",
    title: "Сохранить как шаблон",
    description: "Шаблон хранится отдельно. Если вы потом измените доску, он останется прежним.",
    submit: "Сохранить шаблон",
    done: "Шаблон сохранён",
  },
  use: {
    open: "Использовать",
    openNamed: "Использовать {name}",
    title: "Новая доска по шаблону",
    description: "На доске будет копия содержимого. Сам шаблон не изменится.",
  },
  deletion: {
    inLessons:
      "{count, plural, one {Доска пропадёт из # урока.} few {Доска пропадёт из # уроков.} many {Доска пропадёт из # уроков.} other {Доска пропадёт из # урока.}}",
    open: "Удалить",
    submit: "Удалить",
    board: {
      title: "Удалить доску «{name}»?",
      description: "Доска и всё, что на ней есть, будут удалены. Отменить это нельзя.",
    },
    template: {
      title: "Удалить шаблон «{name}»?",
      description: "Доски, созданные по нему, останутся. Отменить это нельзя.",
    },
  },
  card: {
    title: "Доска",
    template: "Шаблон",
    notSaved: "То, что вы добавили после этого, не сохранено.",
    reload: "Открыть сохранённую версию",
  },
  status: {
    saved: "Сохранено",
    saving: "Сохраняем…",
    offline: "Нет связи. Продолжайте рисовать, сохраним позже",
    rejected: "Не сохранено",
    viewOnly: "Только просмотр",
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
    [BoardErrorCode.TemplateNotAttachable]: "Сам шаблон нельзя добавить в урок. Добавьте его копию",
    [BoardErrorCode.Full]: "На доске закончилось место. Продолжите на новой",
    [BoardErrorCode.TooManyImages]: "На доске слишком много изображений. Продолжите на новой",
    [BoardErrorCode.ImageNotSupported]: "Не удалось открыть изображение. Выберите файл JPEG, PNG, GIF или WebP",
  },
  lesson: {
    insertImage: "Вставить на доску",
    chooseForImage: "Выберите доску для изображения",
    cancelImage: "Не вставлять",
    title: "Доски",
    empty: "Здесь появятся доски, которые откроет преподаватель.",
    emptyTutor: "Добавьте доску. Ученики не увидят её, пока вы её не откроете.",
    open: "Открыта ученикам",
    drawAfter: "Ученики могут рисовать после урока",
    drawingIsOff: "На этой доске рисование выключено. Откройте её и выберите, кто может рисовать.",
    remove: "Убрать доску «{name}» из урока",
    removed: "Доска убрана из урока и осталась в библиотеке",
    backToList: "Назад к доскам урока",
    add: {
      open: "Добавить доску",
      board: "Из моих досок",
      template: "Из шаблона",
      hidden: "Ученики не увидят её, пока вы её не откроете.",
      alreadyAdded: "Уже добавлена",
      empty: {
        board: "В библиотеке пока нет досок.",
        template: "Шаблонов пока нет.",
      },
    },
  },
  drawing: {
    open: "Кто рисует",
    title: "Кто может рисовать",
    description: "Первый переключатель меняет настройку у всех учеников. Вы можете рисовать всегда.",
    everyone: "Все ученики могут рисовать",
    students: "Ученики",
    empty: "Ученики появятся здесь, когда доска будет добавлена в урок.",
  },
};
