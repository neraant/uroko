export const MINIMUM_PASSWORD_LENGTH = 8;

export const authTexts = {
  signIn: {
    title: "Sign in",
    description: "Use your email and password.",
    submit: "Sign in",
    noAccount: "No account yet?",
    signUpLink: "Sign up",
  },
  signUp: {
    title: "Sign up",
    description: "Create an account with email and password.",
    submit: "Sign up",
    hasAccount: "Already have an account?",
    signInLink: "Sign in",
  },
  fields: {
    name: "Name",
    email: "Email",
    password: "Password",
  },
  validation: {
    nameRequired: "Name is required",
    emailInvalid: "Enter a valid email",
    passwordRequired: "Password is required",
    passwordTooShort: `Use at least ${MINIMUM_PASSWORD_LENGTH} characters`,
  },
  currentUser: {
    signedInAs: "Signed in as",
    signOut: "Sign out",
  },
  errors: {
    INVALID_EMAIL_OR_PASSWORD: "Wrong email or password.",
    USER_ALREADY_EXISTS: "This email is already registered.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "This email is already registered.",
  },
} as const;
