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
  admin: "/admin",
  adminUsers: "/admin/users",
  adminLog: "/admin/log",
  devFiles: "/dev/files",
  devGoogle: "/dev/google",
  devMail: "/dev/mail",
} as const;

const PUBLIC_PATHS: readonly string[] = [
  routes.signIn,
  routes.signUp,
  routes.forgotPassword,
  routes.resetPassword,
  routes.devFiles,
  routes.devGoogle,
  routes.devMail,
];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname) || pathname.startsWith(`${routes.invite}/`);
}
