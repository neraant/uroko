import { type DatabaseType, type DbClientType, runAfterCommit, type TransactionType } from "@workspace/database/client";
import { CountUnreadUseCase } from "#src/module/notification/application/count-unread.use-case";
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
import { RecipientReader } from "#src/module/notification/application/recipient.reader";
import {
  createNotificationEmailJob,
  NOTIFICATION_EMAIL_KIND,
} from "#src/module/notification/application/send-notification-email.job";
import { SetEmailSwitchUseCase } from "#src/module/notification/application/set-email-switch.use-case";
import { EmailSwitchDrizzleRepository } from "#src/module/notification/infrastructure/email-switch.drizzle.repository";
import { NotificationDrizzleRepository } from "#src/module/notification/infrastructure/notification.drizzle.repository";
import { createNotificationRouter } from "#src/module/notification/transport/notification.router";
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
  services: { email: Pick<EmailPortType, "send">; realtime: Pick<RealtimePortType, "publish"> };
  config: { baseUrl: string };
  outbox: { bindTo: (client: DbClientType) => OutboxPortType };
  modules: () => {
    student: { api: StudentCardPortType };
    auth: { api: UserPortType };
    profile: { api: PreferencesPortType };
  };
};

export function createNotificationModule({ db, services, config, outbox, modules }: NotificationModuleDepsType) {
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
        email: services.email,
        baseUrl: config.baseUrl,
      }),
    },
    sweep: [],
    fileAccess: {},
    channels: {},
    deletion: [],
  } satisfies AppModuleType<TransactionType>;
}
