import { SIGN_IN_PATH, withReturnPath } from "@workspace/contract/auth/auth.return-path";
import { toLocale } from "@workspace/contract/shared/locale.detect";
import type { LocaleType } from "@workspace/contract/shared/locale.schema";

export const REQUEST_PATH_HEADER = "x-uroko-path";

export const routes = {
  home: "/",
  signIn: SIGN_IN_PATH,
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  invite: "/invite",
  dashboard: "/dashboard",
  calendar: "/calendar",
  students: "/students",
  groups: "/groups",
  lessons: "/lessons",
  newLesson: "/lessons/new",
  chats: "/chats",
  boards: "/boards",
  boardTemplates: "/boards/templates",
  homework: "/homework",
  homeworkDrafts: "/homework/drafts",
  homeworkLibrary: "/homework/library",
  homeworkNew: "/homework/new",
  homeworkReview: "/homework/review",
  payments: "/payments",
  settings: "/settings",
  settingsAccount: "/settings/account",
  settingsGoogle: "/settings/google",
  settingsNotifications: "/settings/notifications",
  admin: "/admin",
  adminUsers: "/admin/users",
  adminLog: "/admin/log",
  devGoogle: "/dev/google",
  devMail: "/dev/mail",
} as const;

export const LANDING_PATHS = { home: "", privacy: "/privacy", terms: "/terms", contacts: "/contacts" } as const;
export type LandingPathType = (typeof LANDING_PATHS)[keyof typeof LANDING_PATHS];

export function getLandingUrl(locale: LocaleType, path: LandingPathType = LANDING_PATHS.home): string {
  return `/${locale}${path}`;
}

export function getLandingLocale(pathname: string): LocaleType | undefined {
  return toLocale(pathname.split("/")[1]);
}

const PUBLIC_PATHS: readonly string[] = [
  routes.home,
  routes.signIn,
  routes.signUp,
  routes.forgotPassword,
  routes.resetPassword,
  routes.devGoogle,
  routes.devMail,
];

export function getSignInPath(returnPath: string | null): string {
  return withReturnPath(routes.signIn, returnPath);
}

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname) || pathname.startsWith(`${routes.invite}/`);
}
