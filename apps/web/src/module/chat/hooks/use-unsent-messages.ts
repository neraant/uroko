import { useMutation, useMutationState, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import type { MessageDtoType, SendMessageInputType } from "@workspace/contract/chat/chat.schema";
import type { FileDtoType } from "@workspace/contract/file/file.schema";
import { useEffect, useSyncExternalStore } from "react";
import { messagesQuery } from "@/module/chat/utils/chat.query";
import { type UnsentMessageType, unsentMessages } from "@/shared/auth/unsent-messages.store";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

export type OutgoingMessageType = UnsentMessageType & { isSending: boolean };

export function useUnsentMessages(chatId: string, sentMessages: MessageDtoType[]) {
  const queryClient = useQueryClient();
  const toErrorMessage = useErrorMessage();
  const { data: scope } = useSuspenseQuery(orpc.auth.me.queryOptions());
  const key = `${scope.actor.userId}.${chatId}`;
  const unsent = useSyncExternalStore(
    unsentMessages.subscribe,
    () => unsentMessages.get(key),
    unsentMessages.getOnServer,
  );

  const { mutate } = useMutation(
    orpc.chat.send.mutationOptions({
      networkMode: "always",
      scope: { id: `chat.send.${chatId}` },
      onSuccess: async (message) => {
        addToFeed(message);
        unsentMessages.remove(key, [message.id]);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: orpc.chat.list.key() }),
          queryClient.invalidateQueries({ queryKey: orpc.chat.materials.key() }),
        ]);
      },
      onError: (error, { messageId }) => unsentMessages.setError(key, messageId, toErrorMessage(error)),
    }),
  );
  const sendingIds = useMutationState({
    filters: { mutationKey: orpc.chat.send.mutationKey(), status: "pending" },
    select: ({ state }) => (state.variables as SendMessageInputType | undefined)?.messageId,
  });

  const sentIds = new Set(sentMessages.map(({ id }) => id));
  const deliveredIds = unsent.map(({ messageId }) => messageId).filter((id) => sentIds.has(id));
  const delivered = deliveredIds.join();
  useEffect(() => {
    if (delivered !== "") {
      unsentMessages.remove(key, delivered.split(","));
    }
  }, [key, delivered]);

  function addToFeed(message: MessageDtoType) {
    queryClient.setQueryData(messagesQuery(chatId).queryKey, (feed) => {
      const [newest, ...older] = feed?.pages ?? [];
      if (!feed || !newest || newest.items.some(({ id }) => id === message.id)) {
        return feed;
      }
      return { ...feed, pages: [{ ...newest, items: [message, ...newest.items] }, ...older] };
    });
  }

  return {
    outgoing: unsent
      .filter(({ messageId }) => !sentIds.has(messageId))
      .map((message): OutgoingMessageType => ({ ...message, isSending: sendingIds.includes(message.messageId) })),
    send: (text: string, files: FileDtoType[]) => {
      const messageId = crypto.randomUUID();
      unsentMessages.save(key, { messageId, text, files, createdAt: new Date(), errorText: null });
      mutate({ id: chatId, messageId, text, fileIds: files.map(({ id }) => id) });
    },
    sendAgain: ({ messageId, text, files }: UnsentMessageType) => {
      unsentMessages.setError(key, messageId, null);
      mutate({ id: chatId, messageId, text, fileIds: files.map(({ id }) => id) });
    },
    discard: ({ messageId }: UnsentMessageType) => unsentMessages.remove(key, [messageId]),
  };
}
