import { BusySlotErrorCode, type BusySlotErrorCodeType } from "@workspace/contract/lesson/busy-slot.error-code";
import { LessonErrorCode, type LessonErrorCodeType } from "@workspace/contract/lesson/lesson.error-code";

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
  card: {
    title: "Lesson",
    participants: "Participants",
    price: "Price",
    leftGroup: "You are no longer in this group, so its materials are closed.",
  },
  create: {
    title: "New lesson",
    date: "Date",
    time: "Start",
    duration: "Duration, minutes",
    price: "Price",
    pricePerStudent: "Price per student",
    personalPrices: "Members with a personal price keep it.",
    format: "Where the lesson takes place",
    formats: {
      uroko: "Call in Uroko",
      meet: "Google Meet",
      in_person: "In person",
    },
    submit: "Create lesson",
    overlap: {
      title: "You already have plans at this time",
      busy: "Busy",
      hint: "You can still create the lesson.",
    },
  },
  list: {
    upcoming: "Upcoming",
    past: "Past",
    empty: {
      upcoming: "Not a single lesson in sight",
      past: "No past lessons yet",
    },
    loadMore: "Load more",
    retry: "Try again",
  },
  status: {
    scheduled: "Scheduled",
    completed: "Completed",
    cancelled: "Cancelled",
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
  errors: {
    [LessonErrorCode.NotFound]: "We couldn’t find this lesson",
    [LessonErrorCode.AudienceNotFound]: "This student or group no longer exists",
    [LessonErrorCode.StudentArchived]: "This student is archived. Restore them to plan lessons.",
    [LessonErrorCode.GroupTooLarge]: "A call in Uroko fits up to 9 students. Choose Google Meet or in person.",
    [LessonErrorCode.GroupEmpty]: "There is no one in this group yet. Add students first.",
    [LessonErrorCode.NotScheduled]: "Only a scheduled lesson can be moved.",
    [BusySlotErrorCode.NotFound]: "This busy time is already gone. Refresh the page.",
  } satisfies Record<LessonErrorCodeType | BusySlotErrorCodeType, string>,
} as const;
