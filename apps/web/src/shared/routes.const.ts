export const routes = {
  home: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
  devGoogle: "/dev/google",
  devMail: "/dev/mail",
} as const;

export const PUBLIC_PATHS: readonly string[] = [routes.signIn, routes.signUp, routes.devGoogle, routes.devMail];
