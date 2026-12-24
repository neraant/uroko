export const texts = {
  app: {
    title: "Uroko",
    description: "Everything a tutor needs in one place",
  },
  home: {
    title: "Home",
    description: "Only signed-in users can see this page.",
  },
  loading: {
    label: "Loading",
  },
  error: {
    title: "Something went wrong",
    tryAgain: "Try again",
    goHome: "Go home",
    generic: "Something went wrong. Try again later.",
    codes: {
      BAD_REQUEST: "Some of the data is not valid.",
      UNAUTHORIZED: "Sign in to continue.",
      FORBIDDEN: "You do not have access to this.",
      NOT_FOUND: "This could not be found.",
      CONFLICT: "This was changed by someone else. Reload and try again.",
      UNPROCESSABLE_CONTENT: "Some of the data is not valid.",
    },
  },
  notFound: {
    title: "Page not found",
    description: "This page does not exist.",
    goHome: "Go home",
  },
} as const;
