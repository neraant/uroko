import { ExampleErrorCode, type ExampleErrorCodeType } from "@workspace/contract/example/example.error-code";

export const exampleTexts = {
  page: {
    title: "Examples",
    description: "Only you can see your examples.",
  },
  fields: {
    title: "Title",
    newTitle: "New title",
  },
  validation: {
    titleRequired: "Title is required",
    titleTooLong: (maximum: number | bigint) => `Use at most ${maximum} characters`,
  },
  create: {
    submit: "Create",
  },
  rename: {
    open: "Rename",
    submit: "Save",
    cancel: "Cancel",
  },
  list: {
    empty: "No examples yet. Create the first one.",
    loadMore: "Load more",
    retry: "Try again",
  },
} as const;

export const exampleErrorTexts = {
  [ExampleErrorCode.NotFound]: "This example no longer exists",
  [ExampleErrorCode.TitleTaken]: "This title already exists",
} satisfies Record<ExampleErrorCodeType, string>;
