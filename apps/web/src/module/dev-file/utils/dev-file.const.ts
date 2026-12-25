export const DEV_FILES = [
  { name: "Homework photo.svg", contentType: "image/svg+xml" },
  { name: "Exercises.pdf", contentType: "application/pdf" },
  { name: "Listening.wav", contentType: "audio/wav" },
  { name: "Damaged.pdf", contentType: "application/pdf" },
  { name: "Vocabulary.csv", contentType: "text/csv" },
] as const;

export type DevFileNameType = (typeof DEV_FILES)[number]["name"];
