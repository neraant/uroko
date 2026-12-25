import { z } from "zod";

const unsentMessageSchema = z.object({
  messageId: z.uuid(),
  text: z.string(),
  createdAt: z.coerce.date(),
  errorText: z.string().nullable(),
});
export type UnsentMessageType = z.infer<typeof unsentMessageSchema>;

const EMPTY: UnsentMessageType[] = [];
const listeners = new Set<VoidFunction>();
const loaded = new Map<string, UnsentMessageType[]>();

const toStorageKey = (key: string) => `uroko.unsent-messages.${key}`;

function readStored(key: string): UnsentMessageType[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(toStorageKey(key)) ?? "[]");
    return z.array(unsentMessageSchema).catch(EMPTY).parse(stored);
  } catch {
    return EMPTY;
  }
}

function store(key: string, messages: UnsentMessageType[]): void {
  try {
    if (messages.length === 0) {
      sessionStorage.removeItem(toStorageKey(key));
    } else {
      sessionStorage.setItem(toStorageKey(key), JSON.stringify(messages));
    }
  } catch {
    // The storage can be full or blocked. Then the messages live until the page is reloaded.
  }
}

function get(key: string): UnsentMessageType[] {
  const messages = loaded.get(key) ?? readStored(key);
  loaded.set(key, messages);
  return messages;
}

function set(key: string, messages: UnsentMessageType[]): void {
  loaded.set(key, messages);
  store(key, messages);
  listeners.forEach((listener) => listener());
}

export const unsentMessages = {
  get,
  getOnServer: () => EMPTY,
  subscribe: (listener: VoidFunction) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  save: (key: string, message: UnsentMessageType) =>
    set(key, [...get(key).filter(({ messageId }) => messageId !== message.messageId), message]),
  setError: (key: string, messageId: string, errorText: string | null) =>
    set(
      key,
      get(key).map((message) => (message.messageId === messageId ? { ...message, errorText } : message)),
    ),
  remove: (key: string, messageIds: string[]) =>
    set(
      key,
      get(key).filter(({ messageId }) => !messageIds.includes(messageId)),
    ),
};
