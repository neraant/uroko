import { implement } from "@orpc/server";
import { notificationContract } from "@workspace/contract/notification/notification.contract";
import type { CountUnreadUseCase } from "#src/module/notification/application/count-unread.use-case";
import type { ListEmailSwitchesUseCase } from "#src/module/notification/application/list-email-switches.use-case";
import type { ListNotificationsUseCase } from "#src/module/notification/application/list-notifications.use-case";
import type { MarkAllReadUseCase } from "#src/module/notification/application/mark-all-read.use-case";
import type { MarkReadUseCase } from "#src/module/notification/application/mark-read.use-case";
import type { SetEmailSwitchUseCase } from "#src/module/notification/application/set-email-switch.use-case";
import { authedMiddleware, type RequestContextType, requestContextMiddleware } from "#src/shared/orpc/orpc.middleware";

const os = implement(notificationContract)
  .$context<RequestContextType>()
  .use(requestContextMiddleware)
  .use(authedMiddleware);

type NotificationRouterDepsType = {
  listNotifications: ListNotificationsUseCase;
  countUnread: CountUnreadUseCase;
  markRead: MarkReadUseCase;
  markAllRead: MarkAllReadUseCase;
  listEmailSwitches: ListEmailSwitchesUseCase;
  setEmailSwitch: SetEmailSwitchUseCase;
};

export function createNotificationRouter(useCases: NotificationRouterDepsType) {
  const { listNotifications, countUnread, markRead, markAllRead, listEmailSwitches, setEmailSwitch } = useCases;

  return os.router({
    list: os.list.handler(({ input, context }) => listNotifications.execute(context.scope, input)),
    countUnread: os.countUnread.handler(({ context }) => countUnread.execute(context.scope)),
    markRead: os.markRead.handler(({ input, context }) => markRead.execute(context.scope, input)),
    markAllRead: os.markAllRead.handler(({ input, context }) => markAllRead.execute(context.scope, input)),
    listEmailSwitches: os.listEmailSwitches.handler(({ context }) => listEmailSwitches.execute(context.scope)),
    setEmailSwitch: os.setEmailSwitch.handler(({ input, context }) => setEmailSwitch.execute(context.scope, input)),
  });
}
