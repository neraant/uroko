import { GoogleErrorCode, type GoogleErrorCodeType } from "@workspace/contract/google/google.error-code";
import { GoogleConnectResult, type GoogleConnectResultType } from "@workspace/contract/google/google.schema";

export const googleEn = {
  connect: {
    title: "Google Calendar",
    description:
      "Your lessons will appear in your Google Calendar and stay up to date. Changes you make in Google don’t affect the lessons.",
    submit: "Connect Google Calendar",
  },
  results: {
    [GoogleConnectResult.Denied]: "You didn’t allow access, so Google Calendar isn’t connected.",
    [GoogleConnectResult.NotGranted]:
      "Uroko can’t add lessons without access to your calendar. Connect again and tick the calendar permissions.",
    [GoogleConnectResult.Failed]: "We couldn’t connect Google Calendar. Try again.",
  } satisfies Record<Exclude<GoogleConnectResultType, "connected">, string>,
  connection: {
    connected: "Connected",
    calendar: "Calendar for lessons",
    calendarHint: "You can choose any calendar you own. Lessons move there within a few minutes.",
    chooseCalendar: "Choose a calendar",
    noCalendar: {
      title: "Choose another calendar",
      description: "The calendar for lessons was deleted or closed for changes. Lessons aren’t being added to Google.",
    },
    calendarsFailed: "Google isn’t responding, so we can’t show your calendars.",
    retry: "Try again",
    saved: "Calendar changed",
  },
  reconnect: {
    title: "Reconnect Google Calendar",
    description: "Uroko lost access to your Google account. Your schedule works, but lessons aren’t reaching Google.",
    submit: "Reconnect",
  },
  disconnect: {
    open: "Disconnect",
    title: "Disconnect Google Calendar?",
    description:
      "New lessons and changes will stop appearing in Google. Lessons that are already there will stay, and you can delete them yourself.",
    submit: "Disconnect",
    cancel: "Cancel",
  },
  errors: {
    [GoogleErrorCode.NotConnected]: "Google Calendar isn’t connected. Reload the page.",
    [GoogleErrorCode.ReconnectNeeded]: "Uroko lost access to Google. Connect it again.",
    [GoogleErrorCode.CalendarNotFound]: "This calendar is no longer available. Choose another one.",
    [GoogleErrorCode.OnlyOwner]: "Only the tutor can connect their own Google account.",
  } satisfies Record<GoogleErrorCodeType, string>,
} as const;
