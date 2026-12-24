export const commonEn = {
  app: {
    title: "Uroko",
    description: "Everything a tutor needs in one place",
  },
  home: {
    title: "Home",
    description: "Only signed-in users can see this page.",
  },
  language: {
    label: "Language",
  },
  loading: "Loading…",
  validation: {
    required: "Fill in this field",
    tooShort: "Use at least {minimum, plural, one {# character} other {# characters}}",
    tooLong: "Use at most {maximum, plural, one {# character} other {# characters}}",
    email: "Enter a valid email, like name@example.com",
    invalid: "Check this value",
  },
  error: {
    title: "Something went wrong",
    generic: "Something went wrong on our side. Try again in a minute.",
    tooManyRequests: "Too many attempts in a row. Wait a minute and try again.",
    tryAgain: "Try again",
    goHome: "Go home",
  },
  errors: {
    BAD_REQUEST: "Some of the data is not valid. Check it and try again.",
    UNAUTHORIZED: "Sign in to continue.",
    FORBIDDEN: "You don’t have access to this.",
    NOT_FOUND: "We couldn’t find this. It may have been deleted.",
    CONFLICT: "Someone has already changed this. Reload the page and try again.",
    UNPROCESSABLE_CONTENT: "Some of the data is not valid. Check it and try again.",
    NETWORK_ERROR: "No connection. Check your internet and try again.",
  },
  notFound: {
    title: "Page not found",
    description: "The link may be old, or the page has moved.",
    goHome: "Go home",
  },
} as const;
