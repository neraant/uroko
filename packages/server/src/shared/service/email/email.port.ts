export type EmailContentType = {
  subject: string;
  html: string;
  text: string;
};

export type EmailMessageType = EmailContentType & {
  idempotencyKey: string;
  to: { email: string; name?: string };
};

export type EmailPortType = {
  send: (message: EmailMessageType) => Promise<void>;
};

export class EmailNotSentError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`The email service refused the email: ${status} ${code}`);
    this.name = "EmailNotSentError";
  }
}
