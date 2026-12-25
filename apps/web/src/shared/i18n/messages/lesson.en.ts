export const lessonEn = {
  calendar: {
    title: "Calendar",
    today: "Today",
    previous: "Back",
    next: "Forward",
    view: "Calendar view",
    views: {
      day: "Day",
      week: "Week",
      month: "Month",
      list: "List",
    },
    filter: {
      audience: "Student or group",
      everyone: "All students and groups",
      group: "Group",
      cancelled: "Cancelled lessons",
    },
    markBusy: "Mark busy time",
    busy: "Busy",
    cancelled: "cancelled",
    empty: {
      title: "Not a single lesson in sight",
      description: "Planned lessons will swim in here.",
    },
  },
  busySlot: {
    createTitle: "Busy time",
    editTitle: "Change busy time",
    fields: {
      title: "What’s happening",
      titleHint: "Optional. Students don’t see your busy time.",
      startDate: "Starts on",
      startTime: "At",
      endDate: "Ends on",
      endTime: "Until",
    },
    endBeforeStart: "The end must be later than the start",
    save: "Save",
    delete: "Delete",
  },
  errors: {
    BUSY_SLOT_NOT_FOUND: "This busy time is already gone. Refresh the page.",
  },
  card: {
    title: "Lesson",
  },
  materials: {
    title: "Materials",
    empty: "The topic and files of the lesson will appear here.",
  },
  plan: {
    title: "Plan",
    empty: "The lesson plan will appear here.",
  },
  attendance: {
    title: "Attendance",
    empty: "After the lesson you’ll see here who was there.",
  },
} as const;
