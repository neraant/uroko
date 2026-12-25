import {
  type NotificationContentType,
  type NotificationLessonType,
  NotificationType,
  type PeriodType,
} from "@workspace/contract/notification/notification.schema";
import { Locale, type LocaleType } from "@workspace/contract/shared/locale.schema";
import { formatMoney } from "@workspace/contract/shared/money.format";
import { notificationEn, type NotificationTextsType } from "#src/shared/notification/notification.en";
import { notificationRu } from "#src/shared/notification/notification.ru";

export const NOTIFICATION_TEXTS: Record<LocaleType, NotificationTextsType> = {
  [Locale.En]: notificationEn,
  [Locale.Ru]: notificationRu,
};

type RecipientType = { locale: LocaleType; timeZone: string };
type NotificationTextType = { title: string; paragraphs: string[]; action: { label: string; path: string } };
type DetailType = [label: keyof NotificationTextsType["label"], value: string | null];
type DataType<TType extends NotificationContentType["type"]> = Extract<
  NotificationContentType,
  { type: TType }
>["data"];
type WriterType = ReturnType<typeof createWriter>;

export function createNotificationText(
  notification: NotificationContentType,
  recipient: RecipientType,
): NotificationTextType {
  const writer = createWriter(recipient);

  switch (notification.type) {
    case NotificationType.LessonReminder:
      return describeLessonReminder(notification.data, writer);
    case NotificationType.LessonChanged:
      return describeLessonChange(notification.data, writer);
    case NotificationType.RescheduleRequested:
      return describeRescheduleRequest(notification.data, writer);
    case NotificationType.RescheduleAnswered:
      return describeRescheduleAnswer(notification.data, writer);
    case NotificationType.HomeworkAssigned:
      return describeAssignedHomework(notification.data, writer);
    case NotificationType.HomeworkDueSoon:
      return describeDueHomework(notification.data, writer);
    case NotificationType.HomeworkSubmitted:
      return describeSubmittedHomework(notification.data, writer);
    case NotificationType.HomeworkReviewed:
      return describeReviewedHomework(notification.data, writer);
    case NotificationType.PaymentReminder:
      return describePaymentReminder(notification.data, writer);
    case NotificationType.ChatUnread:
      return describeUnreadChats(notification.data, writer);
    case NotificationType.RecordingChanged:
      return describeRecording(notification.data, writer);
  }
}

function createWriter({ locale, timeZone }: RecipientType) {
  const texts = NOTIFICATION_TEXTS[locale];
  const dateFormat = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  });

  return {
    texts,
    moment: (value: Date) => dateFormat.format(value),
    period: ({ startsAt, endsAt }: PeriodType) => dateFormat.formatRange(startsAt, endsAt),
    money: (amount: number, currency: Parameters<typeof formatMoney>[1]) => formatMoney(amount, currency, locale),
    details: (...details: DetailType[]) =>
      details
        .filter(([, value]) => value)
        .map(([label, value]) => createRow(texts.label[label], value))
        .join("\n"),
  };
}

const createRow = (label: string, value: string | number | null) => `${label}: ${value}`.replace(/\s+/g, " ");

const lessonPath = (lesson: { id: string }) => `/lessons/${lesson.id}`;
const homeworkPath = (homework: { id: string }) => `/homework/${homework.id}`;

const nameForTutor = ({ studentName, groupName }: NotificationLessonType) => groupName ?? studentName ?? "";
const nameForStudent = ({ tutorName, groupName }: NotificationLessonType) => groupName ?? tutorName;

const detailsForTutor = ({ studentName, groupName, topic }: NotificationLessonType): DetailType[] => [
  ["student", studentName],
  ["group", groupName],
  ["topic", topic],
];
const detailsForStudent = ({ tutorName, groupName, topic }: NotificationLessonType): DetailType[] => [
  ["tutor", tutorName],
  ["group", groupName],
  ["topic", topic],
];

function describeLessonReminder(
  { lesson, recipientRole, hoursBefore, isUrokoCall }: DataType<"lessonReminder">,
  { texts, period, details }: WriterType,
): NotificationTextType {
  const isTutor = recipientRole === "tutor";
  const isJoining = isUrokoCall && hoursBefore === 1;

  return {
    title: `${texts.lessonReminder.title[hoursBefore]}: ${isTutor ? nameForTutor(lesson) : nameForStudent(lesson)}`,
    paragraphs: [
      details(["when", period(lesson)], ...(isTutor ? detailsForTutor(lesson) : detailsForStudent(lesson))),
      ...(isJoining ? [texts.lessonReminder.joining[recipientRole]] : []),
    ],
    action: isJoining
      ? { label: texts.action.joinLesson, path: `${lessonPath(lesson)}/call` }
      : { label: texts.action.openLesson, path: lessonPath(lesson) },
  };
}

function describeLessonChange(data: DataType<"lessonChanged">, writer: WriterType): NotificationTextType {
  const { texts, period, details } = writer;
  const { lesson } = data;
  const name = nameForStudent(lesson);
  const openLesson = { label: texts.action.openLesson, path: lessonPath(lesson) };
  const openCalendar = { label: texts.action.openCalendar, path: "/calendar" };

  switch (data.change) {
    case "created": {
      const { title, seriesTitle, series } = texts.lessonCreated;
      if (!data.series) {
        return {
          title: `${title}: ${name}`,
          paragraphs: [details(["when", period(lesson)], ...detailsForStudent(lesson))],
          action: openLesson,
        };
      }
      return {
        title: `${seriesTitle}: ${name}`,
        paragraphs: [
          details(...detailsForStudent(lesson)),
          [series[data.series.intervalWeeks], ...data.series.firstLessons.map(period)].join("\n"),
          ...(data.series.lastLesson ? [details(["lastLesson", period(data.series.lastLesson)])] : []),
        ],
        action: openCalendar,
      };
    }
    case "rescheduled": {
      const { title, seriesTitle, series } = texts.lessonRescheduled;
      return {
        title: `${data.isSeries ? seriesTitle : title}: ${name}`,
        paragraphs: [
          details(["was", period(data.previous)], ["now", period(lesson)]),
          details(...detailsForStudent(lesson), ["reason", data.reason]),
          ...(data.isSeries ? [series] : []),
        ],
        action: data.isSeries ? openCalendar : openLesson,
      };
    }
    case "cancelled": {
      const { title, seriesTitle, series } = texts.lessonCancelled;
      return {
        title: `${data.isSeries ? seriesTitle : title}: ${name}`,
        paragraphs: [
          details(["when", period(lesson)], ...detailsForStudent(lesson), ["reason", data.reason]),
          ...(data.isSeries ? [series] : []),
        ],
        action: data.isSeries ? openCalendar : openLesson,
      };
    }
  }
}

function describeRescheduleRequest(
  { lesson, studentName, proposed, comment }: DataType<"rescheduleRequested">,
  { texts, period, details }: WriterType,
): NotificationTextType {
  return {
    title: `${texts.rescheduleRequested.title}: ${studentName}`,
    paragraphs: [
      details(["when", period(lesson)], ["proposed", period(proposed)]),
      details(...detailsForTutor({ ...lesson, studentName }), ["comment", comment]),
      texts.rescheduleRequested.text,
    ],
    action: { label: texts.action.openRequest, path: lessonPath(lesson) },
  };
}

function describeRescheduleAnswer(
  { answer, lessonBeforeAnswer: lesson, proposed }: DataType<"rescheduleAnswered">,
  { texts, period, details }: WriterType,
): NotificationTextType {
  const isAccepted = answer === "accepted";

  return {
    title: `${texts.rescheduleAnswered.title[answer]}: ${nameForStudent(lesson)}`,
    paragraphs: [
      isAccepted
        ? details(["was", period(lesson)], ["now", period(proposed)])
        : details(["when", period(lesson)], ["proposed", period(proposed)]),
      details(...detailsForStudent(lesson)),
      ...(isAccepted ? [] : [texts.rescheduleAnswered.declined]),
    ],
    action: { label: texts.action.openLesson, path: lessonPath(lesson) },
  };
}

function describeAssignedHomework(
  { homework, dueAt }: DataType<"homeworkAssigned">,
  { texts, moment, details }: WriterType,
): NotificationTextType {
  return {
    title: `${texts.homeworkAssigned.title}: ${homework.title}`,
    paragraphs: [details(["dueAt", dueAt && moment(dueAt)], ["tutor", homework.tutorName])],
    action: { label: texts.action.openHomework, path: homeworkPath(homework) },
  };
}

function describeDueHomework(
  { homework, dueAt }: DataType<"homeworkDueSoon">,
  { texts, moment, details }: WriterType,
): NotificationTextType {
  return {
    title: `${texts.homeworkDueSoon.title}: ${homework.title}`,
    paragraphs: [details(["dueAt", moment(dueAt)], ["tutor", homework.tutorName]), texts.homeworkDueSoon.text],
    action: { label: texts.action.openHomework, path: homeworkPath(homework) },
  };
}

function describeSubmittedHomework(
  { homework, workId, studentName, isLate }: DataType<"homeworkSubmitted">,
  { texts, details }: WriterType,
): NotificationTextType {
  return {
    title: `${texts.homeworkSubmitted.title}: ${homework.title}`,
    paragraphs: [details(["student", studentName]), ...(isLate ? [texts.homeworkSubmitted.late] : [])],
    action: { label: texts.action.openWork, path: `${homeworkPath(homework)}?work=${workId}` },
  };
}

function describeReviewedHomework(
  { homework, verdict, grade }: DataType<"homeworkReviewed">,
  { texts, details }: WriterType,
): NotificationTextType {
  return {
    title: `${texts.homeworkReviewed.title[verdict]}: ${homework.title}`,
    paragraphs: [
      details(["grade", grade], ["tutor", homework.tutorName]),
      ...(verdict === "needs_changes" ? [texts.homeworkReviewed.needsChanges] : []),
    ],
    action: { label: texts.action.openHomework, path: homeworkPath(homework) },
  };
}

function describePaymentReminder(
  { tutorName, debts }: DataType<"paymentReminder">,
  { texts, money, details }: WriterType,
): NotificationTextType {
  return {
    title: `${texts.paymentReminder.title}: ${tutorName}`,
    paragraphs: [
      texts.paymentReminder.text,
      details(...debts.map(({ amount, currency }): DetailType => ["amountDue", money(amount, currency)])),
      texts.paymentReminder.alreadyPaid,
    ],
    action: { label: texts.action.openPayments, path: "/payments" },
  };
}

function describeUnreadChats({ chats }: DataType<"chatUnread">, { texts }: WriterType): NotificationTextType {
  const [firstChat, ...otherChats] = chats;

  return {
    title: texts.chatUnread.title(chats.reduce((total, { unreadCount }) => total + unreadCount, 0)),
    paragraphs: [chats.map(({ name, unreadCount }) => createRow(name, unreadCount)).join("\n")],
    action:
      otherChats.length === 0
        ? { label: texts.action.openChat, path: `/chats/${firstChat.id}` }
        : { label: texts.action.openChats, path: "/chats" },
  };
}

function describeRecording(
  data: DataType<"recordingChanged">,
  { texts, moment, period, details }: WriterType,
): NotificationTextType {
  const { lesson, state } = data;
  const lessonDetails: DetailType[] = [["when", period(lesson)], ...detailsForTutor(lesson)];
  const title = `${texts.recordingChanged.title[state]}: ${nameForTutor(lesson)}`;

  switch (data.state) {
    case "ready":
      return {
        title,
        paragraphs: [
          details(...lessonDetails),
          ...(data.isIncomplete ? [texts.recordingChanged.incomplete] : []),
          details(["deletedAt", moment(data.expiresAt)]),
        ],
        action: { label: texts.action.openRecording, path: lessonPath(lesson) },
      };
    case "failed":
      return {
        title,
        paragraphs: [texts.recordingChanged.failed, details(...lessonDetails)],
        action: { label: texts.action.openLesson, path: lessonPath(lesson) },
      };
    case "expiring":
      return {
        title,
        paragraphs: [
          details(["deletedAt", moment(data.expiresAt)]),
          details(...lessonDetails),
          texts.recordingChanged.expiring,
        ],
        action: { label: texts.action.openRecording, path: lessonPath(lesson) },
      };
  }
}
