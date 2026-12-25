export const notificationEn = {
  label: {
    tutor: "Tutor",
    student: "Student",
    group: "Group",
    topic: "Topic",
    when: "When",
    lastLesson: "Last lesson",
    was: "Was",
    now: "Now",
    proposed: "Suggested time",
    reason: "Reason",
    comment: "Comment",
    dueAt: "Due",
    grade: "Grade",
    amountDue: "Amount due",
    deletedAt: "Will be deleted",
  },
  action: {
    openLesson: "Open lesson",
    joinLesson: "Join the lesson",
    openCalendar: "Open calendar",
    openRequest: "Open request",
    openHomework: "Open homework",
    openWork: "Open the work",
    openPayments: "Open payments",
    openChat: "Open chat",
    openChats: "Open chats",
    openRecording: "Open recording",
  },
  lessonReminder: {
    title: { 1: "Lesson in 1 hour", 24: "Lesson in 24 hours" },
    joining: {
      tutor: "Students can join 10 minutes before the start.",
      student: "You can join 10 minutes before the start.",
    },
  },
  lessonCreated: {
    title: "New lesson",
    seriesTitle: "New recurring lessons",
    series: {
      1: "The lessons repeat every week. The first ones:",
      2: "The lessons repeat every two weeks. The first ones:",
    },
  },
  lessonRescheduled: {
    title: "Lesson rescheduled",
    seriesTitle: "Lessons rescheduled",
    series: "The lessons after this one have changed too. All the new times are in the calendar.",
  },
  lessonCancelled: {
    title: "Lesson cancelled",
    seriesTitle: "Lessons cancelled",
    series: "The lessons after this one in the series are cancelled too.",
  },
  rescheduleRequested: {
    title: "Request to reschedule",
    text: "The lesson will not move until you accept the request.",
  },
  rescheduleAnswered: {
    title: { accepted: "Reschedule request accepted", declined: "Reschedule request declined" },
    declined: "The lesson stays at the same time.",
  },
  homeworkAssigned: { title: "New homework" },
  homeworkDueSoon: { title: "Homework due soon", text: "You have not submitted this homework yet." },
  homeworkSubmitted: { title: "Homework submitted", late: "The work was submitted after the due date." },
  homeworkReviewed: {
    title: { accepted: "Homework accepted", needs_changes: "Homework needs changes" },
    needsChanges: "See what to change and submit the homework again.",
  },
  paymentReminder: {
    title: "Payment reminder",
    text: "Your tutor reminds you about an unpaid balance.",
    alreadyPaid: "Already paid? Let your tutor know, and they will record the payment.",
  },
  chatUnread: {
    title: (count: number) => (count === 1 ? "1 unread message" : `${count} unread messages`),
  },
  recordingChanged: {
    title: {
      ready: "Recording is ready",
      failed: "Recording failed",
      expiring: "Recording will be deleted soon",
    },
    incomplete: "The recording is incomplete: part of the lesson was not saved.",
    failed: "We could not save the recording of this lesson.",
    expiring: "Download the recording if you want to keep it.",
  },
  emailNote: "You can turn off emails like this one in Uroko, under Settings, Notifications.",
};
export type NotificationTextsType = typeof notificationEn;
