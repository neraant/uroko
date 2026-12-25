import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import type { LegalDocumentType } from "@/module/landing/content/legal-document.type";

const UPDATED_ON = "2026-12-24";

export const terms: Record<LocaleType, LegalDocumentType> = {
  en: {
    title: "Terms of use",
    summary: "The rules for tutors and students who use Uroko.",
    updatedOn: UPDATED_ON,
    sections: [
      {
        title: "What Uroko is",
        paragraphs: [
          "Uroko is a tool for private tutors and their students: a schedule, video lessons, whiteboards, chats, homework and payment records. By creating an account you agree to these terms.",
          "Uroko does not teach and does not choose tutors. The tutor and the student agree on lessons, prices and results between themselves.",
        ],
      },
      {
        title: "Your account",
        paragraphs: [
          "Give a real email address, keep your password to yourself and do not share the account with others. If you think someone else has got in, change the password and write to us.",
        ],
      },
      {
        title: "Tutors",
        paragraphs: [
          "Add only the student data you need for teaching, and only if you have the right to do so. If a student is a child, get the consent of a parent or guardian first, including consent to call recordings.",
          "Taxes, receipts and other duties to the state and to your students stay with you.",
        ],
      },
      {
        title: "Payments between tutors and students",
        paragraphs: [
          "Uroko does not accept or transfer money for lessons. It only keeps the records a tutor enters. If the records and the real payments differ, the tutor and the student settle it between themselves.",
        ],
      },
      {
        title: "Your materials",
        paragraphs: [
          "Everything you upload or create stays yours. You allow us to store, process and show it to the people you gave access to, only so that Uroko can work.",
          "Upload only what you have the right to use. A recording opened to you may be watched for study and must not be published without the consent of everyone in it.",
        ],
      },
      {
        title: "What is not allowed",
        paragraphs: [
          "Do not break the law, insult or threaten others, send spam or malware, try to get into other people’s data or disrupt the service. We may block an account that does this. If you think it was a mistake, write to us.",
        ],
      },
      {
        title: "How the service works",
        paragraphs: [
          "We do our best to keep Uroko available and your data safe, but we cannot promise that it will never fail. Calls also depend on your internet connection and on other companies’ services. Keep your own copies of what matters most to you.",
          "As far as the law allows, we are not responsible for lost income or other indirect losses.",
        ],
      },
      {
        title: "Leaving Uroko",
        paragraphs: [
          "You can stop using Uroko and ask for your account to be deleted at any time. The privacy policy describes what happens to the data.",
        ],
      },
      {
        title: "Changes",
        paragraphs: [
          "If these terms change, we will update the date at the top. We will tell you about important changes in advance. Questions about the terms go to the address on the contacts page.",
        ],
      },
    ],
  },
  ru: {
    title: "Условия использования",
    summary: "Правила для репетиторов и учеников, которые пользуются Uroko.",
    updatedOn: UPDATED_ON,
    sections: [
      {
        title: "Что такое Uroko",
        paragraphs: [
          "Uroko помогает репетиторам и их ученикам: в нём есть расписание, видеоуроки, доски, чаты, домашние задания и учёт оплат. Создавая аккаунт, вы соглашаетесь с этими условиями.",
          "Uroko не обучает и не подбирает репетиторов. Об уроках, ценах и результатах репетитор и ученик договариваются сами.",
        ],
      },
      {
        title: "Ваш аккаунт",
        paragraphs: [
          "Указывайте настоящий email, никому не сообщайте пароль и не передавайте аккаунт другим. Если вам кажется, что в него вошёл кто-то ещё, смените пароль и напишите нам.",
        ],
      },
      {
        title: "Репетиторам",
        paragraphs: [
          "Добавляйте только те данные учеников, которые нужны для занятий, и только если имеете на это право. Если ученик ещё ребёнок, сначала получите согласие родителя или опекуна, в том числе на запись звонков.",
          "Налоги, чеки и другие обязанности перед государством и учениками остаются на вас.",
        ],
      },
      {
        title: "Оплата между репетитором и учеником",
        paragraphs: [
          "Uroko не принимает и не переводит деньги за уроки, а только хранит записи, которые вносит репетитор. Если записи расходятся с настоящими оплатами, репетитор и ученик решают это между собой.",
        ],
      },
      {
        title: "Ваши материалы",
        paragraphs: [
          "Всё, что вы загружаете или создаёте, остаётся вашим. Вы разрешаете нам хранить, обрабатывать и показывать это людям, которым дали доступ, и только для того, чтобы Uroko работал.",
          "Загружайте только то, что имеете право использовать. Открытую вам запись урока можно смотреть для учёбы, но нельзя публиковать без согласия всех, кто в ней участвует.",
        ],
      },
      {
        title: "Чего делать нельзя",
        paragraphs: [
          "Нельзя нарушать закон, оскорблять других и угрожать им, рассылать спам и вредоносные программы, пытаться получить чужие данные и мешать работе сервиса. За это мы можем заблокировать аккаунт. Если вы считаете, что это ошибка, напишите нам.",
        ],
      },
      {
        title: "Как работает сервис",
        paragraphs: [
          "Мы стараемся, чтобы Uroko был доступен, а данные были в безопасности, но не можем обещать, что сбоев не будет никогда. Звонки зависят ещё и от вашего интернета и от сервисов других компаний. Храните копии самого важного у себя.",
          "Насколько это позволяет закон, мы не отвечаем за упущенный доход и другие косвенные убытки.",
        ],
      },
      {
        title: "Если вы уходите",
        paragraphs: [
          "Вы можете в любой момент перестать пользоваться Uroko и попросить удалить аккаунт. Что будет с данными, описано в политике конфиденциальности.",
        ],
      },
      {
        title: "Изменения",
        paragraphs: [
          "Если условия изменятся, мы обновим дату вверху страницы. О важных изменениях мы предупредим заранее. Вопросы об условиях можно задать по адресу на странице контактов.",
        ],
      },
    ],
  },
};
