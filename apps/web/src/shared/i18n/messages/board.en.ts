import { BoardErrorCode, type BoardErrorCodeType } from "@workspace/contract/board/board.error-code";

export const boardEn = {
  library: {
    title: "Whiteboards",
    empty: {
      title: "No whiteboards yet",
      description: "Whiteboards you prepare for lessons will be kept here.",
    },
  },
  card: {
    title: "Whiteboard",
    notSaved: "What you added after this is not saved.",
    reload: "Open the saved version",
  },
  status: {
    saved: "Saved",
    saving: "Saving…",
    offline: "No connection. Keep drawing, we will save it later",
    rejected: "Not saved",
  },
  errors: {
    [BoardErrorCode.NotFound]: "This whiteboard does not exist or is closed to you",
    [BoardErrorCode.DrawingForbidden]: "You cannot draw on this whiteboard right now",
    [BoardErrorCode.ChangeInvalid]: "The change could not be saved. Reload the page",
    [BoardErrorCode.ChangeTooLarge]: "This change is too large to save. Add less at a time",
    [BoardErrorCode.Full]: "This whiteboard is full. Continue on a new one",
  } satisfies Record<BoardErrorCodeType, string>,
  lesson: {
    title: "Whiteboards",
    empty: "Whiteboards of this lesson will appear here.",
  },
} as const;
