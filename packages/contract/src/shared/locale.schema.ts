import { z } from "zod";

export const Locale = { En: "en", Ru: "ru" } as const;
export type LocaleType = (typeof Locale)[keyof typeof Locale];

export const localeSchema = z.enum(Locale);
