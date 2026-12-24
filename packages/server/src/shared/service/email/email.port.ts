export type EmailMessageType = {
  to: { email: string; name?: string };
  subject: string;
  html: string;
  text: string;
};

export type EmailPortType = {
  send: (message: EmailMessageType) => Promise<void>;
};
