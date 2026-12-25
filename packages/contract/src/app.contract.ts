import type { ContractRouterClient } from "@orpc/contract";
import { adminContract } from "#src/admin/admin.contract";
import { analyticsContract } from "#src/analytics/analytics.contract";
import { authContract } from "#src/auth/auth.contract";
import { billingContract } from "#src/billing/billing.contract";
import { boardContract } from "#src/board/board.contract";
import { callContract } from "#src/call/call.contract";
import { chatContract } from "#src/chat/chat.contract";
import { dashboardContract } from "#src/dashboard/dashboard.contract";
import { exampleContract } from "#src/example/example.contract"; // TEMPLATE-EXAMPLE
import { fileContract } from "#src/file/file.contract";
import { googleContract } from "#src/google/google.contract";
import { groupContract } from "#src/group/group.contract";
import { homeworkContract } from "#src/homework/homework.contract";
import { invitationContract } from "#src/invitation/invitation.contract";
import { lessonContract } from "#src/lesson/lesson.contract";
import { notificationContract } from "#src/notification/notification.contract";
import { profileContract } from "#src/profile/profile.contract";
import { recordingContract } from "#src/recording/recording.contract";
import { studentContract } from "#src/student/student.contract";

export const appContract = {
  auth: authContract,
  profile: profileContract,
  student: studentContract,
  group: groupContract,
  invitation: invitationContract,
  lesson: lessonContract,
  file: fileContract,
  chat: chatContract,
  board: boardContract,
  call: callContract,
  recording: recordingContract,
  google: googleContract,
  homework: homeworkContract,
  billing: billingContract,
  dashboard: dashboardContract,
  notification: notificationContract,
  admin: adminContract,
  analytics: analyticsContract,
  example: exampleContract, // TEMPLATE-EXAMPLE
};

export type AppContractType = typeof appContract;

export type AppClientType = ContractRouterClient<AppContractType>;
