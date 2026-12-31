import { orpc } from "@/shared/orpc/orpc.client";

export const messagesQuery = (chatId: string) =>
  orpc.chat.messages.infiniteOptions({
    input: (before: number | undefined) => ({ id: chatId, before }),
    initialPageParam: undefined,
    getNextPageParam: ({ nextBefore }) => nextBefore,
  });

export const materialsQuery = (chatId: string) =>
  orpc.chat.materials.infiniteOptions({
    input: (before: number | undefined) => ({ id: chatId, before }),
    initialPageParam: undefined,
    getNextPageParam: ({ nextBefore }) => nextBefore,
  });

export const lessonChatQuery = (lessonId: string) => orpc.chat.ofLesson.queryOptions({ input: { id: lessonId } });

export const chatQuery = (chatId: string) => orpc.chat.get.queryOptions({ input: { id: chatId } });
