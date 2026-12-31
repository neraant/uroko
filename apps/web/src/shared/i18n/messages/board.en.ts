import { BoardErrorCode, type BoardErrorCodeType } from "@workspace/contract/board/board.error-code";

export const boardEn = {
  library: {
    title: "Whiteboards",
    boards: "My whiteboards",
    changed: "Changed {date}",
    actions: "Actions for {name}",
    loadMore: "Load more",
    retry: "Try again",
    empty: {
      board: {
        title: "No whiteboards yet",
        description: "Whiteboards you prepare for lessons will be kept here.",
        action: "Create the first whiteboard",
      },
      template: {
        title: "No templates yet",
        description: "Open the menu of a whiteboard and save it as a template to start new ones from it.",
      },
    },
  },
  templates: {
    title: "Templates",
  },
  form: {
    name: "Name",
    cancel: "Cancel",
  },
  create: {
    open: "New whiteboard",
    title: "New whiteboard",
    submit: "Create",
  },
  rename: {
    open: "Rename",
    title: "Rename",
    submit: "Save",
  },
  copy: {
    open: "Make a copy",
    title: "Make a copy",
    name: "{name} (copy)",
    submit: "Copy",
    done: "Copy created",
  },
  saveTemplate: {
    open: "Save as template",
    title: "Save as template",
    description: "The template is a separate copy. What you draw on the whiteboard later does not change it.",
    submit: "Save template",
    done: "Template saved",
  },
  use: {
    open: "Use",
    openNamed: "Use {name}",
    title: "New whiteboard from the template",
    description: "The whiteboard gets a copy of the content. The template does not change.",
  },
  deletion: {
    open: "Delete",
    submit: "Delete",
    board: {
      title: "Delete “{name}”?",
      description: "The whiteboard and everything on it will be deleted. This cannot be undone.",
    },
    template: {
      title: "Delete the template “{name}”?",
      description: "Whiteboards made from it will stay. This cannot be undone.",
    },
  },
  card: {
    title: "Whiteboard",
    template: "Template",
    notSaved: "What you added after this is not saved.",
    reload: "Open the saved version",
  },
  status: {
    saved: "Saved",
    saving: "Saving…",
    offline: "No connection. Keep drawing, we will save it later",
    rejected: "Not saved",
  },
  tool: {
    stickyNote: "Sticky note",
  },
  image: {
    uploads: "Images being added",
    notAdded: "The image was not added.",
  },
  errors: {
    [BoardErrorCode.NotFound]: "This whiteboard does not exist or is closed to you",
    [BoardErrorCode.DrawingForbidden]: "You cannot draw on this whiteboard right now",
    [BoardErrorCode.ChangeInvalid]: "The change could not be saved. Reload the page",
    [BoardErrorCode.ChangeTooLarge]: "This change is too large to save. Add less at a time",
    [BoardErrorCode.Full]: "This whiteboard is full. Continue on a new one",
    [BoardErrorCode.TooManyImages]: "This whiteboard has too many images. Continue on a new one",
    [BoardErrorCode.ImageNotSupported]: "This image could not be opened. Use a JPEG, PNG, GIF or WebP file",
  } satisfies Record<BoardErrorCodeType, string>,
  lesson: {
    title: "Whiteboards",
    empty: "Whiteboards of this lesson will appear here.",
  },
} as const;
