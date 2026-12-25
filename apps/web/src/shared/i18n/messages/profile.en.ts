export const profileEn = {
  fields: {
    name: "Name",
    language: "Language",
    timeZone: "Time zone",
    currency: "Currency",
    lessonDuration: "Lesson duration, minutes",
    lessonPrice: "Lesson price",
  },
  placeholders: {
    currency: "Choose a currency",
  },
  hints: {
    timeZone: "All times in Uroko are shown in this time zone.",
    teaching: "We fill these in for you when you plan a new lesson. You can change them in each lesson.",
    lessonDuration: "From {min, number} to {max, number} minutes",
    lessonPrice: "For one student. Leave it empty if you have no usual price.",
  },
  save: "Save",
  saved: "Saved",
  timeZoneBanner: {
    title: "Your device is in another time zone",
    description: "Uroko shows times in {saved}, and this device is set to {browser}.",
    switch: "Switch to device time",
    keep: "Keep as is",
  },
} as const;
