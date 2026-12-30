import {
  emailSwitchesDtoSchema,
  markAllNotificationsReadInputSchema,
  markNotificationReadInputSchema,
  notificationPageSchema,
  setEmailSwitchInputSchema,
  unreadCountSchema,
} from "#src/notification/notification-center.schema";
import { oc } from "#src/shared/base.contract";
import { paginationInputSchema } from "#src/shared/pagination.schema";

const tags = ["Notification"];

export const notificationContract = {
  list: oc
    .route({ method: "GET", path: "/notifications", summary: "List your notifications, newest first", tags })
    .input(paginationInputSchema)
    .output(notificationPageSchema),
  countUnread: oc
    .route({ method: "GET", path: "/notifications/unread-count", summary: "Count your unread notifications", tags })
    .output(unreadCountSchema),
  markRead: oc
    .route({
      method: "POST",
      path: "/notifications/{id}/read",
      successStatus: 204,
      summary: "Mark a notification as read",
      tags,
    })
    .input(markNotificationReadInputSchema),
  markAllRead: oc
    .route({
      method: "POST",
      path: "/notifications/read",
      successStatus: 204,
      summary: "Mark notifications as read up to a time",
      tags,
    })
    .input(markAllNotificationsReadInputSchema),
  listEmailSwitches: oc
    .route({
      method: "GET",
      path: "/notifications/email-switches",
      summary: "List the events of your role and whether each one sends an email",
      tags,
    })
    .output(emailSwitchesDtoSchema),
  setEmailSwitch: oc
    .route({
      method: "PUT",
      path: "/notifications/email-switches/{type}",
      successStatus: 204,
      summary: "Turn the emails about an event on or off",
      tags,
    })
    .input(setEmailSwitchInputSchema),
};
