import { type DatabaseType, type DbClientType, runAfterCommit, type TransactionType } from "@workspace/database/client";
import { CountUnreadUseCase } from "#src/module/notification/application/count-unread.use-case";
import { HomeworkReminder } from "#src/module/notification/application/homework.reminder";
import { LessonReminder } from "#src/module/notification/application/lesson.reminder";
import { ListEmailSwitchesUseCase } from "#src/module/notification/application/list-email-switches.use-case";
import { ListNotificationsUseCase } from "#src/module/notification/application/list-notifications.use-case";
import { MarkAllReadUseCase } from "#src/module/notification/application/mark-all-read.use-case";
import { MarkReadUseCase } from "#src/module/notification/application/mark-read.use-case";
import { NotificationPublisher } from "#src/module/notification/application/notification.publisher";
import { NotifyUseCase } from "#src/module/notification/application/notify.use-case";
import type {
  PreferencesPortType,
  StudentCardPortType,
  UserPortType,
} from "#src/module/notification/application/port/notification.port";
import type { NewNotificationType } from "#src/module/notification/application/port/notify.port";
import type {
  DeadlinePortType,
  LessonPortType,
  ReminderPeoplePortType,
  SendReminderType,
  UnreadPortType,
} from "#src/module/notification/application/port/reminder.port";
import { RecipientReader } from "#src/module/notification/application/recipient.reader";
import { ReminderRelevance } from "#src/module/notification/application/reminder.relevance";
import {
  createNotificationEmailJob,
  NOTIFICATION_EMAIL_KIND,
} from "#src/module/notification/application/send-notification-email.job";
import { SetEmailSwitchUseCase } from "#src/module/notification/application/set-email-switch.use-case";
import { UnreadReminder } from "#src/module/notification/application/unread.reminder";
import { EmailSwitchDrizzleRepository } from "#src/module/notification/infrastructure/email-switch.drizzle.repository";
import { NotificationDrizzleRepository } from "#src/module/notification/infrastructure/notification.drizzle.repository";
import { createNotificationRouter } from "#src/module/notification/transport/notification.router";
import type { LoggerType } from "#src/shared/log/app.logger";
import type { AppModuleType } from "#src/shared/module/app.module";
import type { OutboxPortType } from "#src/shared/outbox/outbox.port";
import type { EmailPortType } from "#src/shared/service/email/email.port";
import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

export type NotificationApiType = {
  notify: (tx: TransactionType, notification: NewNotificationType) => Promise<void>;
};

export type NotificationHistoryApiType = {
  bindTo: (client: DbClientType) => Pick<NotificationDrizzleRepository, "listLastCreated">;
};

type NotificationModuleDepsType = {
  db: DatabaseType;
  logger: LoggerType;
  services: { email: Pick<EmailPortType, "send">; realtime: Pick<RealtimePortType, "publish"> };
  config: { baseUrl: string };
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  modules: () => {
    student: { api: StudentCardPortType & { listOfTutor: ReminderPeoplePortType["listStudents"] } };
    auth: { api: UserPortType & { findWorkspace: ReminderPeoplePortType["findTutor"] } };
    group: { api: { listNames: ReminderPeoplePortType["listGroupNames"] } };
    lesson: { api: LessonPortType };
    homework: { api: { deadlines: DeadlinePortType } };
    chat: { api: { unread: UnreadPortType } };
    profile: { api: PreferencesPortType };
  };
};

export function createNotificationModule({
  db,
  logger,
  services,
  config,
  outbox,
  modules,
}: NotificationModuleDepsType) {
  const notifications = new NotificationDrizzleRepository(db);
  const switches = new EmailSwitchDrizzleRepository(db);
  const publisher = new NotificationPublisher(services.realtime);
  const users: UserPortType = { findUser: (userId) => modules().auth.api.findUser(userId) };
  const recipients = new RecipientReader(
    { listOfUser: (userId) => modules().student.api.listOfUser(userId) },
    { findPreferences: (userId) => modules().profile.api.findPreferences(userId) },
  );

  const api: NotificationApiType & NotificationHistoryApiType = {
    notify: (tx, notification) =>
      new NotifyUseCase({
        notifications: new NotificationDrizzleRepository(tx),
        outbox: outbox.bindTo(tx),
        publishLater: (userId) => runAfterCommit(tx, `notification:${userId}`, () => publisher.publishChange(userId)),
      }).execute(notification),
    bindTo: (client) => new NotificationDrizzleRepository(client),
  };

  const people: ReminderPeoplePortType = {
    listStudents: (tutorId, ids) => modules().student.api.listOfTutor(tutorId, ids),
    listGroupNames: (ids) => modules().group.api.listNames(ids),
    findTutor: (userId) => modules().auth.api.findWorkspace(userId),
  };
  const lessons: LessonPortType = {
    find: (id) => modules().lesson.api.find(id),
    listStarting: (range) => modules().lesson.api.listStarting(range),
    findNextStart: (range) => modules().lesson.api.findNextStart(range),
  };
  const deadlines: DeadlinePortType = {
    listUnsubmitted: (range) => modules().homework.api.deadlines.listUnsubmitted(range),
    findUnsubmitted: (work) => modules().homework.api.deadlines.findUnsubmitted(work),
    findNextDueAt: (range) => modules().homework.api.deadlines.findNextDueAt(range),
  };
  const unread: UnreadPortType = {
    listUncheckedMessages: (range) => modules().chat.api.unread.listUncheckedMessages(range),
    keepVisible: (messages) => modules().chat.api.unread.keepVisible(messages),
    listChats: (userId) => modules().chat.api.unread.listChats(userId),
  };
  const send: SendReminderType = (notification) => db.transaction((tx) => api.notify(tx, notification));

  return {
    api,
    router: createNotificationRouter({
      listNotifications: new ListNotificationsUseCase(notifications, recipients),
      countUnread: new CountUnreadUseCase(notifications, recipients),
      markRead: new MarkReadUseCase(notifications, recipients, publisher),
      markAllRead: new MarkAllReadUseCase(notifications, recipients, publisher),
      listEmailSwitches: new ListEmailSwitchesUseCase(switches),
      setEmailSwitch: new SetEmailSwitchUseCase(switches),
    }),
    events: {},
    outbox: {
      [NOTIFICATION_EMAIL_KIND]: createNotificationEmailJob({
        notifications,
        switches,
        recipients,
        users,
        relevance: new ReminderRelevance({ lessons, deadlines, unread }),
        email: services.email,
        baseUrl: config.baseUrl,
      }),
    },
    sweep: [
      new LessonReminder({ lessons, people, send, logger }),
      new HomeworkReminder({ deadlines, people, send, logger }),
      new UnreadReminder({ unread, notifications, send, logger }),
    ],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
