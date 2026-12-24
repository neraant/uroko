export const routes = {
  home: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
} as const;

export const PUBLIC_PATHS: readonly string[] = [routes.signIn, routes.signUp];
