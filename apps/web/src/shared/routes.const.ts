import { SIGN_IN_PATH, withReturnPath } from "@workspace/contract/auth/auth.return-path";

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
  chats: "/chats",
  boards: "/boards",
  homework: "/homework",
  homeworkReview: "/homework/review",
  payments: "/payments",
  settings: "/settings",
  admin: "/admin",
  adminUsers: "/admin/users",
  adminLog: "/admin/log",
  devGoogle: "/dev/google",
  devMail: "/dev/mail",
} as const;

const PUBLIC_PATHS: readonly string[] = [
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
