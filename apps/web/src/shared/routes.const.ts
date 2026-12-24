export const routes = {
  home: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
  devMail: "/dev/mail",
} as const;

export const PUBLIC_PATHS: readonly string[] = [routes.signIn, routes.signUp, routes.devMail];
