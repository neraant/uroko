import type { profileEn } from "@/shared/i18n/messages/profile.en";
import type { TranslationType } from "@/shared/i18n/translation.type";

export const profileRu: TranslationType<typeof profileEn> = {
  fields: {
    name: "Имя",
    language: "Язык",
    timeZone: "Часовой пояс",
    currency: "Валюта",
    lessonDuration: "Длительность урока, минут",
    lessonPrice: "Цена урока",
  },
  placeholders: {
    currency: "Выберите валюту",
  },
  hints: {
    timeZone: "Всё время в Uroko показано в этом часовом поясе.",
    teaching: "Мы подставим эти значения, когда вы создадите новый урок. В каждом уроке их можно изменить.",
    lessonDuration: "От {min, number} до {max, number} минут",
    lessonPrice: "За одного ученика. Оставьте поле пустым, если обычной цены нет.",
  },
  save: "Сохранить",
  saved: "Сохранено",
  timeZoneBanner: {
    title: "Ваше устройство в другом часовом поясе",
    description: "Uroko показывает время по поясу {saved}, а на устройстве установлен {browser}.",
    switch: "Перейти на время устройства",
    keep: "Оставить как есть",
  },
};
