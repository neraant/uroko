export const ExampleErrorCode = {
  NotFound: "EXAMPLE_NOT_FOUND",
  TitleTaken: "EXAMPLE_TITLE_TAKEN",
} as const;
export type ExampleErrorCodeType = (typeof ExampleErrorCode)[keyof typeof ExampleErrorCode];
