import { z } from "zod";

const KEY_PREFIX = "uroko.unsent-work.";

const unsentWorkSchema = z.object({ text: z.string(), savedText: z.string() });
export type UnsentWorkType = z.infer<typeof unsentWorkSchema>;

const attempt = <T>(work: () => T, fallback: T): T => {
  try {
    return work();
  } catch {
    return fallback;
  }
};

function get(key: string): UnsentWorkType | null {
  return attempt(() => unsentWorkSchema.parse(JSON.parse(localStorage.getItem(KEY_PREFIX + key) ?? "null")), null);
}

const remove = (key: string) => attempt(() => localStorage.removeItem(KEY_PREFIX + key), undefined);

export const unsentWork = {
  get,
  save: (key: string, work: UnsentWorkType) =>
    attempt(() => localStorage.setItem(KEY_PREFIX + key, JSON.stringify(work)), undefined),
  remove,
  removeIfSaved: (key: string, savedText: string) => {
    if (get(key)?.text === savedText) {
      remove(key);
    }
  },
  clear: () =>
    attempt(
      () =>
        Object.keys(localStorage)
          .filter((key) => key.startsWith(KEY_PREFIX))
          .forEach((key) => localStorage.removeItem(key)),
      undefined,
    ),
};
