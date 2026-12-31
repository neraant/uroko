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
    inLessons: "{count, plural, one {It will disappear from # lesson.} other {It will disappear from # lessons.}}",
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
    viewOnly: "View only",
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
    [BoardErrorCode.TemplateNotAttachable]: "A template cannot be added to a lesson itself. Add a copy of it",
    [BoardErrorCode.Full]: "This whiteboard is full. Continue on a new one",
    [BoardErrorCode.TooManyImages]: "This whiteboard has too many images. Continue on a new one",
    [BoardErrorCode.ImageNotSupported]: "This image could not be opened. Use a JPEG, PNG, GIF or WebP file",
  } satisfies Record<BoardErrorCodeType, string>,
  lesson: {
    insertImage: "Insert into a whiteboard",
    chooseForImage: "Choose a whiteboard for the image",
    cancelImage: "Don’t insert",
    title: "Whiteboards",
    empty: "Whiteboards the tutor opens for you will appear here.",
    emptyTutor: "Add a whiteboard. Students will not see it until you open it to them.",
    open: "Open to students",
    drawAfter: "Students can draw after the lesson",
    drawingIsOff: "Drawing is turned off on this whiteboard. Open it to choose who can draw.",
    remove: "Remove {name} from the lesson",
    removed: "Removed from the lesson. The whiteboard is still in your library",
    backToList: "Back to the whiteboards of the lesson",
    add: {
      open: "Add a whiteboard",
      board: "From my whiteboards",
      template: "From a template",
      hidden: "Students will not see it until you open it to them.",
      alreadyAdded: "Already added",
      empty: {
        board: "Your library has no whiteboards yet.",
        template: "You have no templates yet.",
      },
    },
  },
  drawing: {
    open: "Who can draw",
    title: "Who can draw",
    description: "The first switch changes the setting of every student. You can always draw.",
    everyone: "All students can draw",
    students: "Students",
    empty: "Students will appear here once the whiteboard is added to a lesson.",
  },
} as const;
