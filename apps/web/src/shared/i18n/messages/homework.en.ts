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
    files: "Files",
    filesMax: "You can attach at most {max, number} files.",
    removeFile: "Remove {name}",
    links: "Links",
    link: "Link {number, number}",
    addLink: "Add a link",
    removeLink: "Remove link {number, number}",
    lesson: "Lesson",
    lessonPlaceholder: "Find a lesson",
    group: "Group",
    groupHint: "Choosing a group adds all its students. Remove those who don’t need this homework.",
    students: "Students",
    studentsPlaceholder: "Find a student",
    dueDate: "Due date",
    dueTime: "Due time",
    assign: "Assign",
    saveDraft: "Save draft",
    save: "Save",
    cancel: "Cancel",
  },
  status: {
    assigned: "Assigned",
    submitted: "Submitted",
    needs_changes: "Needs changes",
    accepted: "Accepted",
    late: "Late",
  },
  mine: {
    from: "From {name}",
    changed: "The tutor changed this homework on {date}",
  },
  card: {
    title: "Assignment",
    view: {
      assigned: "Assigned",
      draft: "Draft",
      template: "In the library",
    },
    files: "Files",
    links: "Links",
    students: "Students",
    lesson: "Lesson on {date}",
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
    [HomeworkErrorCode.HasSubmissions]:
      "A student has already submitted work, so you can’t delete this homework or remove that student.",
    [HomeworkErrorCode.NoStudents]: "Choose at least one student.",
    [HomeworkErrorCode.StudentUnavailable]:
      "One of the students is no longer in the group or is in the archive. Remove them and try again.",
    [HomeworkErrorCode.LessonUnavailable]: "This lesson no longer exists.",
    [HomeworkErrorCode.DueInPast]: "This date has already passed. Choose a later one.",
  } satisfies Record<HomeworkErrorCodeType, string>,
  lesson: {
    title: "Homework",
    empty: "Homework for this lesson will appear here.",
    create: "New homework",
  },
} as const;
