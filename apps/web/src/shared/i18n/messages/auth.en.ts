import { AuthErrorCode } from "@workspace/contract/auth/auth.error-code";

export const authEn = {
  signIn: {
    title: "Sign in",
    description: "Good to see you again! Enter your email and password.",
    submit: "Sign in",
    noAccount: "No account yet?",
    signUpLink: "Sign up",
    forgotPasswordLink: "Forgot your password?",
    confirmed: "Your email is confirmed. Now sign in.",
    passwordChanged: "Your password is changed. Sign in with the new one.",
    accountDeleted: "Your account is deleted. Thank you for being with us.",
    linkExpired: {
      title: "This link no longer works",
      description: "Sign in with your password. If your email is not confirmed yet, we’ll send you a new link.",
    },
  },
  signUp: {
    title: "Sign up",
    description: "Create an account with your email and a password.",
    submit: "Sign up",
    hasAccount: "Already have an account?",
    signInLink: "Sign in",
  },
  google: {
    or: "or",
    submit: "Continue with Google",
  },
  checkEmail: {
    title: "Check your email",
    confirm: "We sent a link to {email}. Open it to confirm your address, then sign in. The link works for 24 hours.",
    reset: "If {email} has an account, we sent it a link to choose a new password. The link works once, for 1 hour.",
    hint: "No email after a few minutes? Check the spam folder and the address.",
    signUpHint:
      "No email after a few minutes? Check the spam folder and the address. If you already have an account, just sign in.",
    sendAgain: "Send again",
    sentAgain: "We sent the email again",
    changeEmail: "Use another email",
  },
  forgotPassword: {
    title: "Forgot your password?",
    description: "Enter your email, and we’ll send you a link to choose a new one.",
    submit: "Send the link",
    signInLink: "Back to sign in",
  },
  resetPassword: {
    title: "New password",
    description: "Choose a new password. We’ll sign you out on all your devices.",
    submit: "Save the password",
    invalidLink: {
      title: "This link no longer works",
      description: "It works once, for 1 hour. Ask for a new one, it takes a minute.",
      action: "Get a new link",
    },
  },
  devices: {
    title: "Your devices",
    description: "Lost a phone or signed in on someone else’s computer? Sign out everywhere, on this device too.",
    signOut: "Sign out on all devices",
    confirm: {
      title: "Sign out on all devices?",
      description: "You’ll need to sign in again on each of them.",
      cancel: "Cancel",
      submit: "Sign out everywhere",
    },
  },
  fields: {
    name: "Name",
    email: "Email",
    password: "Password",
    newPassword: "New password",
  },
  errors: {
    INVALID_EMAIL_OR_PASSWORD: "Wrong email or password.",
    INVALID_TOKEN: "This link no longer works. Ask for a new one.",
    [AuthErrorCode.GoogleEmailNotVerified]:
      "Google hasn’t confirmed this email. Confirm it in your Google account, or use a password.",
    [AuthErrorCode.GoogleNotForAdmin]: "An administrator signs in with an email and password.",
    account_not_linked: "Google hasn’t confirmed this email. Sign in with your password.",
    access_denied: "You cancelled signing in with Google. Try again or use your email.",
    state_mismatch: "Signing in with Google took too long. Try again.",
    invalid_code: "Google didn’t answer. Try again or use your email.",
  },
} as const;
