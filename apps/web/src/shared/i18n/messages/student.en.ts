export const studentEn = {
  list: {
    title: "Students",
    empty: {
      title: "No students yet",
      description:
        "Your fish would love some company. Every student will get a card with lessons, homework and payments.",
    },
  },
  card: {
    title: "Student",
    tabs: {
      lessons: "Lessons",
      homework: "Homework",
      payments: "Payments",
      files: "Files",
      notes: "Notes",
    },
    empty: {
      lessons: "No lessons with this student yet",
      homework: "No homework for this student yet",
      payments: "No charges or payments yet",
      files: "No files for this student yet",
      notes: "No notes about this student yet",
    },
  },
} as const;
