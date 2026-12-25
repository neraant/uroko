import type { LocaleType } from "@workspace/contract/shared/locale.schema";
import { toLocale } from "@/shared/i18n/locale";

export const routes = {
  home: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  invite: "/invite",
  dashboard: "/dashboard",
  calendar: "/calendar",
  students: "/students",
  groups: "/groups",
  lessons: "/lessons",
  chats: "/chats",
  boards: "/boards",
  homework: "/homework",
  homeworkReview: "/homework/review",
  payments: "/payments",
  settings: "/settings",
  settingsGoogle: "/settings/google",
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

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname) || pathname.startsWith(`${routes.invite}/`);
}
