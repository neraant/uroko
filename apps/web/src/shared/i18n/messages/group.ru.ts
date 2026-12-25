import { GroupErrorCode } from "@workspace/contract/group/group.error-code";
import type { groupEn } from "@/shared/i18n/messages/group.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const groupRu: TranslationType<typeof groupEn> = {
  list: {
    title: "Группы",
    empty: {
      title: "Групп пока нет",
      description: "Одна рыбка — ученик, несколько — уже стайка. Ваши группы соберутся здесь.",
    },
    members: "{count, plural, =0 {Нет учеников} one {# ученик} few {# ученика} other {# учеников}}",
    pricePerLesson: "{price} за урок",
    loadMore: "Показать ещё",
    retry: "Попробовать ещё раз",
  },
  card: {
    title: "Группа",
    price: "Цена урока для одного ученика",
  },
  form: {
    name: "Название",
    subject: "Предмет",
    subjectHint: "Необязательно",
    lessonPrice: "Цена урока для одного ученика",
    currency: "Валюта",
    students: "Ученики",
    studentsHint: "Добавить или убрать учеников можно и позже",
    studentsPlaceholder: "Начните вводить имя",
    noStudents: "Некого добавить",
    personalPriceFor: "Цена для ученика {name}",
    otherCurrency: "Этот ученик платит в другой валюте, поэтому укажите цену для него",
    cancel: "Отмена",
  },
  create: {
    open: "Новая группа",
    submit: "Создать группу",
  },
  edit: {
    open: "Изменить",
    title: "Изменить группу",
    submit: "Сохранить",
  },
  members: {
    title: "Ученики",
    empty: "В группе пока никого нет. Добавьте первого ученика.",
    archived: "В архиве",
    personalPrice: "Личная цена",
    noPrice: "Укажите цену",
    actions: "Действия: {name}",
  },
  addMember: {
    open: "Добавить ученика",
    title: "Добавить ученика",
    description: "Ученик попадёт в будущие уроки группы и в её чат.",
    student: "Ученик",
    submit: "Добавить",
    callFull: "У группы запланированы звонки в Uroko, а в звонке помещается до 9 учеников",
  },
  memberPrice: {
    open: "Изменить цену",
    title: "Цена для ученика {name}",
    label: "Личная цена",
    hint: "Оставьте пустым, чтобы действовала цена группы: {price}",
    submit: "Сохранить",
  },
  removeMember: {
    open: "Убрать из группы",
    title: "Убрать ученика {name} из группы?",
    description:
      "Ученик пропадёт из будущих уроков и потеряет доступ к чату и материалам группы. Прошедшие уроки, задания и оплата останутся.",
    submit: "Убрать",
  },
  errors: {
    [GroupErrorCode.NotFound]: "Этой группы больше нет",
    [GroupErrorCode.MemberNotFound]: "Этого ученика уже нет в группе",
    [GroupErrorCode.StudentNotFound]: "Этот ученик в архиве или его больше нет",
    [GroupErrorCode.MemberExists]: "Этот ученик уже в группе",
    [GroupErrorCode.PersonalPriceRequired]: "Укажите личную цену каждому ученику, который платит в другой валюте",
  },
};
