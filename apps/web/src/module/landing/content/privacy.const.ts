import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import type { LegalDocumentType } from "@/module/landing/content/legal-document.type";

const UPDATED_ON = "2026-12-24";

export const privacy: Record<LocaleType, LegalDocumentType> = {
  en: {
    title: "Privacy policy",
    summary: "What Uroko stores about tutors and students, who can see it and how to delete it.",
    updatedOn: UPDATED_ON,
    sections: [
      {
        title: "What we store",
        paragraphs: [
          "Your account: name, email, photo, language, time zone and a password in a protected form. If you sign in with Google, we get your name, email and photo from Google.",
          "What you create while teaching and learning: student cards, lessons, whiteboards, messages, files, homework, reviews, recordings of calls and records of payments. A tutor may enter a student’s name, contacts and the payer’s contacts before the student has an account.",
          "Technical data: the time of your last visit, the IP address and the browser of a session. We need them to keep accounts safe.",
        ],
      },
      {
        title: "Why we need it",
        paragraphs: [
          "To run lessons, keep the schedule and the payment records, send emails you expect, help you when you write to us and protect the service from abuse. We do not sell your data and do not show ads.",
        ],
      },
      {
        title: "Who can see it",
        paragraphs: [
          "A tutor sees the data of their own students. A student sees their own lessons, homework, payments and chats, and the shared lessons, chat and materials of their groups. Other tutors and students have no access.",
          "Uroko administrators can open the data of any user, including chats, files, whiteboards, payments and call recordings. They do this to help users, look into complaints and keep the service working. Each time an administrator opens or changes someone’s data, it is written to a log. In a call, everyone sees that an administrator is present.",
        ],
      },
      {
        title: "Call recordings",
        paragraphs: [
          "Only a tutor can start a recording, and it is off by default. While it is on, everyone in the call sees an indicator, and those who join later see it before joining. If you do not want to be recorded, turn off your camera and microphone or leave the call.",
          "At first only the tutor and an administrator can see a recording. The tutor may open it to the participants. We delete a recording 90 days after it was made, or earlier if the tutor deletes it.",
          "The tutor’s browser makes the recording. Until it is uploaded, parts of it may stay in that browser for up to 24 hours.",
        ],
      },
      {
        title: "Services that help us",
        paragraphs: [
          "We pass data to other companies only as far as their work for Uroko needs it: Vercel runs the app, Neon keeps the database, Cloudflare stores files and recordings, LiveKit carries calls, Upstash delivers updates between open screens, Inngest starts background jobs, Brevo sends emails and PostHog counts product events. The texts of messages and notes, files and recordings never go to analytics.",
          "These companies may process data in other countries.",
        ],
      },
      {
        title: "Google Calendar and Meet",
        paragraphs: [
          "Connecting Google Calendar is optional. With your permission Uroko adds your lessons to the calendar you choose, creates Meet links and reads when you are busy, so that lessons do not overlap. We do not use this data for anything else. You can disconnect Google in the settings at any time.",
        ],
      },
      {
        title: "Cookies",
        paragraphs: [
          "Uroko uses only the cookies it cannot work without: one keeps you signed in, another remembers the language. The chosen theme is kept in the browser. There are no advertising cookies.",
        ],
      },
      {
        title: "Children",
        paragraphs: [
          "If a student is a child, the tutor invites them only with the consent of a parent or guardian, including consent to call recordings. A parent can write to us to see or delete the child’s data.",
        ],
      },
      {
        title: "How long we keep it and how to delete it",
        paragraphs: [
          "We keep the data while the account exists. You can ask for your account to be deleted in the settings, and Uroko will first show what will be lost.",
          "When a tutor’s account is deleted, all their data is deleted with it. When a student’s account is deleted, the tutor keeps the student card and the payment records, and the student’s messages are signed “Deleted user”.",
          "You can also ask us for a copy of your data or for a correction. The address is on the contacts page.",
        ],
      },
      {
        title: "Changes",
        paragraphs: [
          "If this policy changes, we will update the date at the top. We will tell you about important changes in advance.",
        ],
      },
    ],
  },
  ru: {
    title: "Политика конфиденциальности",
    summary: "Какие данные репетиторов и учеников хранит Uroko, кто их видит и как их удалить.",
    updatedOn: UPDATED_ON,
    sections: [
      {
        title: "Что мы храним",
        paragraphs: [
          "Ваш аккаунт: имя, email, фотографию, язык, часовой пояс и пароль в защищённом виде. Если вы входите через Google, мы получаем от Google ваше имя, email и фотографию.",
          "То, что появляется во время учёбы: карточки учеников, уроки, доски, сообщения, файлы, домашние задания, проверки, записи звонков и учёт оплат. Репетитор может указать имя и контакты ученика и плательщика ещё до того, как у ученика появится аккаунт.",
          "Технические данные: время последнего визита, IP-адрес и браузер, с которого вы вошли. Они нужны, чтобы защищать аккаунты.",
        ],
      },
      {
        title: "Зачем нам эти данные",
        paragraphs: [
          "Чтобы проводить уроки, вести расписание и учёт оплат, отправлять письма, которых вы ждёте, помогать, когда вы нам пишете, и защищать сервис от злоупотреблений. Мы не продаём ваши данные и не показываем рекламу.",
        ],
      },
      {
        title: "Кто их видит",
        paragraphs: [
          "Репетитор видит данные своих учеников. Ученик видит свои уроки, задания, оплаты и чаты, а также общие уроки, чат и материалы своих групп. У других репетиторов и учеников доступа нет.",
          "Администраторы Uroko могут открыть данные любого пользователя, включая чаты, файлы, доски, оплаты и записи звонков. Это нужно, чтобы помогать пользователям, разбирать жалобы и поддерживать работу сервиса. Каждый раз, когда администратор открывает или меняет чужие данные, это попадает в журнал. В звонке присутствие администратора видно всем.",
        ],
      },
      {
        title: "Записи звонков",
        paragraphs: [
          "Запись может начать только репетитор, по умолчанию она выключена. Пока идёт запись, все участники видят индикатор, а те, кто подключается позже, видят его до входа. Если вы не хотите попасть в запись, выключите камеру и микрофон или выйдите из звонка.",
          "Сначала запись видят только репетитор и администратор. Репетитор может открыть её участникам. Мы удаляем запись через 90 дней или раньше, если её удалит репетитор.",
          "Запись создаёт браузер репетитора. Пока она не загружена, её части могут храниться в этом браузере до 24 часов.",
        ],
      },
      {
        title: "Сервисы, которые нам помогают",
        paragraphs: [
          "Мы передаём данные другим компаниям только в том объёме, который нужен для работы Uroko: на Vercel работает приложение, в Neon находится база данных, Cloudflare хранит файлы и записи, LiveKit передаёт звонки, Upstash доставляет обновления между открытыми экранами, Inngest запускает фоновые задачи, Brevo отправляет письма, а PostHog считает события в продукте. Тексты сообщений и заметок, файлы и записи в аналитику не попадают.",
          "Эти компании могут обрабатывать данные в других странах.",
        ],
      },
      {
        title: "Google Календарь и Meet",
        paragraphs: [
          "Подключать Google Календарь необязательно. С вашего разрешения Uroko добавляет уроки в выбранный календарь, создаёт ссылки Meet и узнаёт, когда вы заняты, чтобы уроки не пересекались. Для других целей мы эти данные не используем. Отключить Google можно в настройках в любой момент.",
        ],
      },
      {
        title: "Файлы cookie",
        paragraphs: [
          "Uroko использует только те cookie, без которых не может работать: один помнит, что вы вошли, другой хранит язык. Выбранная тема хранится в браузере. Рекламных cookie нет.",
        ],
      },
      {
        title: "Дети",
        paragraphs: [
          "Если ученик ещё ребёнок, репетитор приглашает его только с согласия родителя или опекуна, в том числе на запись звонков. Родитель может написать нам, чтобы посмотреть или удалить данные ребёнка.",
        ],
      },
      {
        title: "Сколько мы храним данные и как их удалить",
        paragraphs: [
          "Мы храним данные, пока существует аккаунт. Попросить об удалении аккаунта можно в настройках, и сначала Uroko покажет, что будет потеряно.",
          "Вместе с аккаунтом репетитора удаляются все его данные. Когда удаляется аккаунт ученика, у репетитора остаются карточка ученика и учёт оплат, а сообщения ученика подписаны «Удалённый пользователь».",
          "Вы также можете попросить у нас копию своих данных или исправить их. Адрес есть на странице контактов.",
        ],
      },
      {
        title: "Изменения",
        paragraphs: [
          "Если политика изменится, мы обновим дату вверху страницы. О важных изменениях мы предупредим заранее.",
        ],
      },
    ],
  },
};
