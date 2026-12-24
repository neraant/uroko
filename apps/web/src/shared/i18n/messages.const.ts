import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import { adminEn } from "@/shared/i18n/messages/admin.en";
import { adminRu } from "@/shared/i18n/messages/admin.ru";
import { authEn } from "@/shared/i18n/messages/auth.en";
import { authRu } from "@/shared/i18n/messages/auth.ru";
import { billingEn } from "@/shared/i18n/messages/billing.en";
import { billingRu } from "@/shared/i18n/messages/billing.ru";
import { boardEn } from "@/shared/i18n/messages/board.en";
import { boardRu } from "@/shared/i18n/messages/board.ru";
import { callEn } from "@/shared/i18n/messages/call.en";
import { callRu } from "@/shared/i18n/messages/call.ru";
import { chatEn } from "@/shared/i18n/messages/chat.en";
import { chatRu } from "@/shared/i18n/messages/chat.ru";
import { commonEn } from "@/shared/i18n/messages/common.en";
import { commonRu } from "@/shared/i18n/messages/common.ru";
import { dashboardEn } from "@/shared/i18n/messages/dashboard.en";
import { dashboardRu } from "@/shared/i18n/messages/dashboard.ru";
import { exampleEn } from "@/shared/i18n/messages/example.en"; // TEMPLATE-EXAMPLE
import { exampleRu } from "@/shared/i18n/messages/example.ru"; // TEMPLATE-EXAMPLE
import { fileEn } from "@/shared/i18n/messages/file.en";
import { fileRu } from "@/shared/i18n/messages/file.ru";
import { googleEn } from "@/shared/i18n/messages/google.en";
import { googleRu } from "@/shared/i18n/messages/google.ru";
import { groupEn } from "@/shared/i18n/messages/group.en";
import { groupRu } from "@/shared/i18n/messages/group.ru";
import { homeworkEn } from "@/shared/i18n/messages/homework.en";
import { homeworkRu } from "@/shared/i18n/messages/homework.ru";
import { invitationEn } from "@/shared/i18n/messages/invitation.en";
import { invitationRu } from "@/shared/i18n/messages/invitation.ru";
import { landingEn } from "@/shared/i18n/messages/landing.en";
import { landingRu } from "@/shared/i18n/messages/landing.ru";
import { lessonEn } from "@/shared/i18n/messages/lesson.en";
import { lessonRu } from "@/shared/i18n/messages/lesson.ru";
import { notificationEn } from "@/shared/i18n/messages/notification.en";
import { notificationRu } from "@/shared/i18n/messages/notification.ru";
import { profileEn } from "@/shared/i18n/messages/profile.en";
import { profileRu } from "@/shared/i18n/messages/profile.ru";
import { recordingEn } from "@/shared/i18n/messages/recording.en";
import { recordingRu } from "@/shared/i18n/messages/recording.ru";
import { studentEn } from "@/shared/i18n/messages/student.en";
import { studentRu } from "@/shared/i18n/messages/student.ru";

export const messages = {
  en: {
    admin: adminEn,
    auth: authEn,
    billing: billingEn,
    board: boardEn,
    call: callEn,
    chat: chatEn,
    common: commonEn,
    dashboard: dashboardEn,
    example: exampleEn, // TEMPLATE-EXAMPLE
    file: fileEn,
    google: googleEn,
    group: groupEn,
    homework: homeworkEn,
    invitation: invitationEn,
    landing: landingEn,
    lesson: lessonEn,
    notification: notificationEn,
    profile: profileEn,
    recording: recordingEn,
    student: studentEn,
  },
  ru: {
    admin: adminRu,
    auth: authRu,
    billing: billingRu,
    board: boardRu,
    call: callRu,
    chat: chatRu,
    common: commonRu,
    dashboard: dashboardRu,
    example: exampleRu, // TEMPLATE-EXAMPLE
    file: fileRu,
    google: googleRu,
    group: groupRu,
    homework: homeworkRu,
    invitation: invitationRu,
    landing: landingRu,
    lesson: lessonRu,
    notification: notificationRu,
    profile: profileRu,
    recording: recordingRu,
    student: studentRu,
  },
} satisfies Record<LocaleType, object>;
