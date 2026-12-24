import type { Formats } from "next-intl";

export const formats = {
  dateTime: {
    date: { dateStyle: "medium" },
    time: { timeStyle: "short" },
    dateTime: { dateStyle: "medium", timeStyle: "short" },
  },
} satisfies Formats;
