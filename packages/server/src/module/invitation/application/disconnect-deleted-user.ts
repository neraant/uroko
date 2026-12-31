import type { AppEventType } from "#src/shared/event/app.event";

type DisconnectDeletedUserDepsType = {
  listCards: (userId: string) => Promise<{ id: string; tutorId: string }[]>;
  disconnect: (cardId: string, now: Date) => Promise<void>;
  publish: (event: AppEventType<"student.disconnected">) => Promise<void>;
};

export async function disconnectDeletedUser(
  { listCards, disconnect, publish }: DisconnectDeletedUserDepsType,
  userId: string,
): Promise<void> {
  const now = new Date();
  const cards = (await listCards(userId)).toSorted((a, b) => (a.tutorId < b.tutorId ? -1 : 1));
  for (const { id } of cards) {
    await disconnect(id, now);
    await publish({ type: "student.disconnected", actorId: userId, studentId: id });
  }
}
