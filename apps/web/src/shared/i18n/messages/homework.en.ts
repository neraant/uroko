import { HomeworkErrorCode, type HomeworkErrorCodeType } from "@workspace/contract/homework/homework.error-code";

export const homeworkEn = {
  tabs: {
    assignments: "Assignments",
    drafts: "Drafts",
    library: "Library",
    review: "To review",
  },
  list: {
    title: "Homework",
    create: "New homework",
    loadMore: "Load more",
    retry: "Try again",
    due: "Due {date}",
    created: "Created {date}",
    submitted: "{done, number} of {total, number} submitted",
    empty: {
      title: "No homework yet",
      description: "A rare moment of peace. Assignments will appear here.",
    },
  },
  drafts: {
    title: "Homework drafts",
    empty: {
      title: "No drafts",
      description: "Homework you start and don’t give yet waits here. Students can’t see it.",
    },
  },
  library: {
    title: "Homework library",
    empty: {
      title: "The library is empty",
      description: "Open any homework and save it to the library to give it again later.",
    },
  },
  review: {
    title: "Homework to review",
    empty: {
      title: "Nothing to review",
      description: "Submitted work will line up here, oldest first.",
    },
  },
  form: {
    newTitle: "New homework",
    editTitle: "Edit homework",
    title: "Title",
    description: "Description",
    links: "Links",
    link: "Link {number, number}",
    addLink: "Add a link",
    removeLink: "Remove link {number, number}",
    saveDraft: "Save draft",
    save: "Save",
    cancel: "Cancel",
  },
  card: {
    title: "Assignment",
    view: {
      assigned: "Assigned",
      draft: "Draft",
      template: "In the library",
    },
    links: "Links",
    edit: "Edit",
    use: "Use",
    saveToLibrary: "Save to library",
    savedToLibrary: "Saved to the library",
    delete: {
      open: "Delete",
      title: "Delete this homework?",
      description: "This can’t be undone.",
      confirm: "Delete",
      cancel: "Cancel",
    },
  },
  errors: {
    [HomeworkErrorCode.NotFound]: "This homework no longer exists.",
    [HomeworkErrorCode.HasSubmissions]: "A student has already submitted work, so this homework can’t be deleted.",
  } satisfies Record<HomeworkErrorCodeType, string>,
} as const;
