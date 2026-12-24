export const authEn = {
  signIn: {
    title: "Sign in",
    description: "Good to see you again! Enter your email and password.",
    submit: "Sign in",
    noAccount: "No account yet?",
    signUpLink: "Sign up",
  },
  signUp: {
    title: "Sign up",
    description: "Create an account with your email and a password.",
    submit: "Sign up",
    hasAccount: "Already have an account?",
    signInLink: "Sign in",
  },
  forgotPassword: {
    title: "Forgot your password?",
  },
  resetPassword: {
    title: "New password",
  },
  fields: {
    name: "Name",
    email: "Email",
    password: "Password",
  },
  errors: {
    INVALID_EMAIL_OR_PASSWORD: "Wrong email or password.",
    USER_ALREADY_EXISTS: "This email is already registered.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "This email is already registered.",
  },
} as const;
