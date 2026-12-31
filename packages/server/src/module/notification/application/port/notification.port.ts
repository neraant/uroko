import type { NotificationContentType } from "@workspace/contract/notification/notification.schema";
import type { EmailSwitchType } from "@workspace/contract/notification/notification-center.schema";
import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import type { NewNotificationType } from "#src/module/notification/application/port/notify.port";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type SavedNotificationType = {
  id: string;
  userId: string;
  studentId: string | null;
  content: NotificationContentType;
  readAt: Date | null;
  createdAt: Date;
};

export type RecipientType = { userId: string; ownStudentIds: string[] };

export type NotificationRepositoryType = {
  insertIfNew(id: string, notification: NewNotificationType): Promise<boolean>;
  find(id: string): Promise<SavedNotificationType | null>;
  list(recipient: RecipientType, page: { after?: KeysetType; limit: number }): Promise<SavedNotificationType[]>;
  listLastCreatedOfUsers(type: NotificationContentType["type"], userIds: string[]): Promise<Map<string, Date>>;
  countUnread(recipient: RecipientType): Promise<number>;
  markRead(recipient: RecipientType, id: string): Promise<"marked" | "unchanged" | "missing">;
  markAllRead(recipient: RecipientType, until: Date): Promise<boolean>;
};

export type EmailSwitchRepositoryType = {
  listDisabled(userId: string): Promise<string[]>;
  save(userId: string, type: EmailSwitchType, isEnabled: boolean): Promise<void>;
};

export type StudentCardPortType = {
  listOfUser(userId: string): Promise<{ id: string }[]>;
};

export type UserPortType = {
  findUser(userId: string): Promise<{ email: string } | null>;
};

export type PreferencesPortType = {
  findPreferences(userId: string): Promise<{ locale: LocaleType; timeZone: string | null } | null>;
};
