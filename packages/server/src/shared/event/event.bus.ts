import type { AppEventNameType, AppEventType } from "#src/shared/event/app.event";

export type EventHandlersType<TTransaction> = {
  [Name in AppEventNameType]?: (event: AppEventType<Name>, tx: TTransaction) => Promise<void>;
};

export function createTransactionalEventBus<TTransaction>() {
  const subscribers: EventHandlersType<TTransaction>[] = [];

  return {
    subscribe: (handlers: EventHandlersType<TTransaction>): void => void subscribers.push(handlers),
    publish: async <TName extends AppEventNameType>(tx: TTransaction, event: AppEventType<TName>): Promise<void> => {
      for (const handlers of subscribers) {
        await handlers[event.type]?.(event, tx);
      }
    },
  };
}
