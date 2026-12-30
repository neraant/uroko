import { inArray } from "drizzle-orm";
import type { DbClientType } from "#src/client";
import { chatMemberTable, chatTable, messageLinkTable, messageTable } from "#src/schema/chat.schema";
import type { SeededPeopleType } from "./seed-people";

const toId = (number: number) => `00000000-0000-4000-8000-000000000${number}`;
const TRAVEL_LINK = "https://en.wikipedia.org/wiki/Lisbon";
const DAY_MS = 24 * 60 * 60 * 1000;

export async function seedChats(db: DbClientType, people: SeededPeopleType): Promise<void> {
  const { tutorId, secondTutorId, miaUserId, leoUserId, sofiaUserId, studentIds, groupId } = people;
  const withMia = { id: toId(301), tutorId, studentId: studentIds.mia };
  const withLeo = { id: toId(302), tutorId, studentId: studentIds.leo };
  const withSofia = { id: toId(303), tutorId, studentId: studentIds.sofia };
  const withMiaAtSecondTutor = { id: toId(304), tutorId: secondTutorId, studentId: studentIds.miaAtSecondTutor };
  const inGroup = { id: toId(305), tutorId, groupId };

  await db.insert(chatTable).values([withMia, withLeo, withSofia, withMiaAtSecondTutor, inGroup]).onConflictDoNothing();
  await db
    .insert(chatMemberTable)
    .values([
      { chatId: withMia.id, userId: tutorId },
      { chatId: withMia.id, userId: miaUserId },
      { chatId: withLeo.id, userId: tutorId },
      { chatId: withLeo.id, userId: leoUserId },
      { chatId: withSofia.id, userId: tutorId },
      { chatId: withSofia.id, userId: sofiaUserId },
      { chatId: withMiaAtSecondTutor.id, userId: secondTutorId },
      { chatId: withMiaAtSecondTutor.id, userId: miaUserId },
      { chatId: inGroup.id, userId: tutorId },
      { chatId: inGroup.id, userId: leoUserId },
      { chatId: inGroup.id, userId: sofiaUserId },
    ])
    .onConflictDoNothing();

  const yesterday = new Date(Date.now() - DAY_MS);
  const joinedAt = new Date(Date.now() - 2 * DAY_MS);
  await db
    .update(chatMemberTable)
    .set({ createdAt: joinedAt })
    .where(
      inArray(chatMemberTable.chatId, [withMia.id, withLeo.id, withSofia.id, withMiaAtSecondTutor.id, inGroup.id]),
    );
  await db
    .insert(messageTable)
    .values([
      {
        id: toId(401),
        chatId: withMia.id,
        authorId: tutorId,
        text: "Hi Mia! How did the reading go?",
        createdAt: yesterday,
      },
      { id: toId(402), chatId: withMia.id, authorId: miaUserId, text: "Good! I have two questions about chapter 3." },
      {
        id: toId(403),
        chatId: inGroup.id,
        authorId: tutorId,
        text: "Welcome to the group! Our first topic is travel.",
        createdAt: yesterday,
      },
      { id: toId(404), chatId: inGroup.id, authorId: leoUserId, text: "Great, I’m flying to Lisbon in May." },
      { id: toId(405), chatId: inGroup.id, authorId: tutorId, text: `Read this before the lesson: ${TRAVEL_LINK}` },
    ])
    .onConflictDoNothing();
  await db
    .insert(messageLinkTable)
    .values({ messageId: toId(405), position: 0, url: TRAVEL_LINK })
    .onConflictDoNothing();
}
