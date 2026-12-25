import { LessonErrorCode, type LessonErrorCodeType } from "@workspace/contract/lesson/lesson.error-code";

export const lessonEn = {
  calendar: {
    title: "Calendar",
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
  } satisfies Record<LessonErrorCodeType, string>,
} as const;
