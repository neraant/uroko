import { randomUUID } from "node:crypto";
import { createRouterClient, type ORPCError } from "@orpc/server";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { ChatErrorCode } from "@workspace/contract/chat/chat.error-code";
import { ChatKind } from "@workspace/contract/chat/chat.schema";
import { parseEnv } from "@workspace/contract/shared/env.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chatTable } from "@workspace/database/schema/chat.schema";
import { groupMemberTable, groupTable } from "@workspace/database/schema/group.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "#src/app/app.container";
import { createChatTransaction } from "#src/module/chat/infrastructure/chat.drizzle.repository";
import { createLogger } from "#src/shared/log/app.logger";
import { createServices } from "#src/shared/service/service.factory";

const BASE_URL = "http://localhost:3000";
const SECRET = "test-secret-test-secret-test-secret";

const toActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: `${userId} (account)`,
  role,
});
const tutor = toActor("tutor", UserRole.Tutor);
const otherTutor = toActor("other-tutor", UserRole.Tutor);
const mia = toActor("mia", UserRole.Student);
const leo = toActor("leo", UserRole.Student);
const nina = toActor("nina", UserRole.Student);
const admin = toActor("admin", UserRole.Admin);
const people = [tutor, otherTutor, mia, leo, nina, admin];

async function createTestApp() {
  const database = await createTestDatabase();
  const { db } = database;
  await db.insert(userTable).values(people.map(({ userId, ...user }) => ({ id: userId, ...user })));

  const logger = createLogger("silent");
  const env = parseEnv({ DATABASE_URL: "unused", BETTER_AUTH_SECRET: SECRET, BETTER_AUTH_URL: BASE_URL });
  const services = createServices(env, logger);
  const auth = { secret: SECRET, baseUrl: BASE_URL, trustedOrigins: [BASE_URL], rateLimit: false };
  const { modules } = createApp({ db, logger, services, auth, apiDocs: false });

  const as = (actor: ActorType, workspace = actor) => {
    const scope: ScopeType = { actor, workspace };
    return createRouterClient(modules.chat.router, {
      context: { headers: new Headers(), logger, openScope: () => Promise.resolve(scope) },
    });
  };
  return { database, services, events: modules.chat.events, as };
}

function createSignal() {
  let send = () => {};
  const received = new Promise<void>((resolve) => (send = resolve));
  return { received, send };
}

const refusal = async (call: Promise<unknown>): Promise<unknown> =>
  call.then(
    () => "allowed",
    (err: ORPCError<string, { code: string }>) => err.data.code,
  );

describe("chat", () => {
  let app: Awaited<ReturnType<typeof createTestApp>>;
  let miaCard: string;
  let leoCard: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.database.drop();
  });

  beforeEach(async () => {
    const { db } = app.database;
    await db.delete(groupTable);
    await db.delete(studentTable);
    [miaCard, leoCard] = [randomUUID(), randomUUID()];
    await db.insert(studentTable).values([
      { id: miaCard, tutorId: tutor.userId, name: "Mia (card)", currency: "EUR" },
      { id: leoCard, tutorId: tutor.userId, name: "Leo (card)", currency: "EUR" },
    ]);
  });

  async function connect(studentId: string, user: ActorType): Promise<void> {
    await app.database.db.transaction(async (tx) => {
      await tx.update(studentTable).set({ userId: user.userId }).where(eq(studentTable.id, studentId));
      await app.events["student.connected"]({ type: "student.connected", actorId: null, studentId }, tx);
    });
  }

  async function openDirectChat(): Promise<string> {
    await connect(miaCard, mia);
    return findChat(mia, ChatKind.Direct);
  }

  async function createGroup(...studentIds: string[]): Promise<string> {
    const groupId = randomUUID();
    await app.database.db.transaction(async (tx) => {
      await tx
        .insert(groupTable)
        .values({ id: groupId, tutorId: tutor.userId, name: "English", lessonPrice: 1500, currency: "EUR" });
      if (studentIds.length > 0) {
        await tx.insert(groupMemberTable).values(studentIds.map((studentId) => ({ groupId, studentId })));
      }
      await app.events["group.created"]({ type: "group.created", actorId: null, groupId }, tx);
    });
    return groupId;
  }

  async function addToGroup(groupId: string, studentId: string): Promise<void> {
    await app.database.db.transaction(async (tx) => {
      await tx.insert(groupMemberTable).values({ groupId, studentId });
      await app.events["group.memberAdded"]({ type: "group.memberAdded", actorId: null, groupId, studentId }, tx);
    });
  }

  async function findChat(user: ActorType, kind: string): Promise<string> {
    const { items } = await app.as(user).list();
    return items.find((chat) => chat.kind === kind)?.id ?? "";
  }

  const send = (client: ReturnType<typeof app.as>, chatId: string, text: string, messageId: string = randomUUID()) =>
    client.send({ id: chatId, messageId, text });

  async function readTexts(user: ActorType, chatId: string): Promise<string[]> {
    return (await app.as(user).messages({ id: chatId })).items.map(({ text }) => text);
  }

  async function readUnread(user: ActorType, chatId: string): Promise<number | undefined> {
    return (await app.as(user).list()).items.find(({ id }) => id === chatId)?.unreadCount;
  }

  const readTitles = async (user: ActorType) => (await app.as(user).list()).items.map(({ title }) => title).sort();

  describe("chats", () => {
    it("open for a connected student and for a new group, named after the other side", async () => {
      expect(await readTitles(tutor)).toEqual([]);

      await connect(miaCard, mia);
      await createGroup(miaCard);

      expect(await readTitles(tutor)).toEqual(["English", "Mia (card)"]);
      expect(await readTitles(mia)).toEqual(["English", "tutor (account)"]);
    });

    it("of the groups open for a student who connects after joining them", async () => {
      await createGroup(miaCard, leoCard);

      await connect(miaCard, mia);

      expect(await readTitles(mia)).toEqual(["English", "tutor (account)"]);
    });

    it("include the group when the student connects and joins it at the same time", async () => {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await app.database.db.update(studentTable).set({ userId: null }).where(eq(studentTable.id, miaCard));
        await app.database.db.delete(chatTable);
        const groupId = await createGroup();

        await Promise.all([connect(miaCard, mia), addToGroup(groupId, miaCard)]);

        expect(await findChat(mia, ChatKind.Group)).not.toBe("");
      }
    });

    it("are sorted by the latest message", async () => {
      await connect(miaCard, mia);
      await connect(leoCard, leo);
      const [withMia, withLeo] = [await findChat(mia, ChatKind.Direct), await findChat(leo, ChatKind.Direct)];
      const readOrder = async () => (await app.as(tutor).list()).items.map(({ id }) => id);

      await send(app.as(leo), withLeo, "Hi");
      await send(app.as(mia), withMia, "Hi");
      expect(await readOrder()).toEqual([withMia, withLeo]);

      await send(app.as(tutor), withLeo, "Hello");
      expect(await readOrder()).toEqual([withLeo, withMia]);
    });
  });

  describe("messages", () => {
    it("are saved once when sent again, also in parallel", async () => {
      const chatId = await openDirectChat();
      const messageId = randomUUID();
      const sendOnce = () => send(app.as(mia), chatId, "Only once", messageId);

      const answers = await Promise.all(Array.from({ length: 5 }, sendOnce));
      answers.push(await sendOnce());

      expect(new Set(answers.map(({ position }) => position)).size).toBe(1);
      expect(await readTexts(tutor, chatId)).toEqual(["Only once"]);
    });

    it("of someone else are not given out by their ID", async () => {
      const chatId = await openDirectChat();
      const messageId = randomUUID();
      await send(app.as(tutor), chatId, "From the tutor", messageId);

      expect(await refusal(send(app.as(mia), chatId, "Mine", messageId))).toBe(ChatErrorCode.MessageIdTaken);
    });

    it("of one chat are saved in the order of their positions", async () => {
      const chatId = await openDirectChat();
      const locked = createSignal();
      const released = createSignal();
      const transaction = createChatTransaction(app.database.db, () => ({
        outbox: { rescheduleSweep: () => Promise.resolve() },
        students: {
          findStudentRelation: () => Promise.resolve({ id: miaCard, archivedAt: null, access: "active" }),
          isGroupMember: () => Promise.resolve(true),
        },
      }));

      const slow = transaction(async ({ chats, messages }) => {
        await chats.lockForMember(chatId, tutor.userId);
        await messages.insertOnce({ id: randomUUID(), chatId, authorId: tutor.userId, text: "First" });
        locked.send();
        await released.received;
      });
      await locked.received;
      let hasSent = false;
      const fast = send(app.as(mia), chatId, "Second").then(() => (hasSent = true));
      await new Promise((resolve) => setTimeout(resolve, 200));
      const hasOvertaken = hasSent;
      released.send();
      await Promise.all([slow, fast]);

      expect(hasOvertaken).toBe(false);
      expect(await readTexts(tutor, chatId)).toEqual(["Second", "First"]);
    });

    it("are read page by page without gaps, newest first", async () => {
      const chatId = await openDirectChat();
      for (const text of ["1", "2", "3", "4", "5"]) {
        await send(app.as(tutor), chatId, text);
      }

      const pages: string[][] = [];
      let before: number | undefined;
      do {
        const page = await app.as(mia).messages({ id: chatId, limit: 2, before });
        pages.push(page.items.map(({ text }) => text));
        before = page.nextBefore ?? undefined;
      } while (before !== undefined && pages.length < 10);

      expect(pages).toEqual([["5", "4"], ["3", "2"], ["1"]]);
    });

    it("of an admin are signed by the admin and unread for both sides", async () => {
      const chatId = await openDirectChat();

      await send(app.as(admin, tutor), chatId, "From support");

      const { items } = await app.as(mia).messages({ id: chatId });
      expect(items).toMatchObject([{ isOwn: false, author: { role: UserRole.Admin } }]);
      expect(items[0]?.author).toEqual({ role: UserRole.Admin });
      expect([await readUnread(tutor, chatId), await readUnread(mia, chatId)]).toEqual([1, 1]);
    });

    it("tell only the members when they are sent and first read", async () => {
      const chatId = await openDirectChat();
      const heard: string[] = [];
      const subscriptions = await Promise.all(
        people.map(({ userId }) =>
          app.services.realtime.subscribe({
            channel: `user:${userId}`,
            onEvent: () => void heard.push(userId),
            onInterrupted: () => undefined,
          }),
        ),
      );

      const { position } = await send(app.as(tutor), chatId, "Hello");
      expect(heard.splice(0).sort()).toEqual(["mia", "tutor"]);
      await app.as(mia).markRead({ id: chatId, position });
      expect(heard.splice(0).sort()).toEqual(["mia", "tutor"]);
      await app.as(mia).markRead({ id: chatId, position });
      expect(heard).toEqual([]);
      await Promise.all(subscriptions.map(({ unsubscribe }) => unsubscribe()));
    });
  });

  describe("the read mark", () => {
    const readReceipt = async (chatId: string) => (await app.as(tutor).get({ id: chatId })).readPosition;

    it("leaves unread only later messages of others and is shown to the other side", async () => {
      const chatId = await openDirectChat();
      await send(app.as(tutor), chatId, "1");
      const second = await send(app.as(tutor), chatId, "2");
      await send(app.as(tutor), chatId, "3");
      await send(app.as(mia), chatId, "Mine");
      expect(await readUnread(mia, chatId)).toBe(3);

      await app.as(mia).markRead({ id: chatId, position: second.position });

      expect(await readUnread(mia, chatId)).toBe(1);
      expect(await readReceipt(chatId)).toBe(second.position);
    });

    it("moves only forward and never past the newest message", async () => {
      const chatId = await openDirectChat();
      const first = await send(app.as(tutor), chatId, "1");

      await app.as(mia).markRead({ id: chatId, position: Number.MAX_SAFE_INTEGER });
      await app.as(mia).markRead({ id: chatId, position: 0 });
      expect(await readReceipt(chatId)).toBe(first.position);

      await send(app.as(tutor), chatId, "2");
      expect(await readUnread(mia, chatId)).toBe(1);
    });

    it("stays where it was when an admin opens the chat", async () => {
      const chatId = await openDirectChat();
      const { position } = await send(app.as(tutor), chatId, "Hello");

      await app.as(admin, mia).markRead({ id: chatId, position });

      expect(await readUnread(mia, chatId)).toBe(1);
    });
  });

  describe("access", () => {
    it("is refused to an outsider in the same way as for a missing chat", async () => {
      const chatId = await openDirectChat();
      await connect(leoCard, leo);
      await send(app.as(tutor), chatId, "Private");

      for (const client of [app.as(leo), app.as(otherTutor), app.as(admin), app.as(admin, leo)]) {
        for (const id of [chatId, randomUUID()]) {
          const calls = [client.get({ id }), client.messages({ id }), client.markRead({ id, position: 1 })];
          calls.push(send(client, id, "Let me in"));
          expect(await Promise.all(calls.map(refusal))).toEqual(calls.map(() => ChatErrorCode.NotFound));
        }
      }
    });

    it("gives a new group member the whole history without unread messages", async () => {
      await connect(leoCard, leo);
      const groupId = await createGroup();
      const chatId = await findChat(tutor, ChatKind.Group);
      await send(app.as(tutor), chatId, "Before Leo");

      await addToGroup(groupId, leoCard);

      expect(await readTexts(leo, chatId)).toEqual(["Before Leo"]);
      expect(await readUnread(leo, chatId)).toBe(0);
    });

    it("ends for a removed group member, the direct chat stays", async () => {
      await connect(leoCard, leo);
      const groupId = await createGroup(leoCard);
      const chatId = await findChat(leo, ChatKind.Group);

      await app.database.db.transaction(async (tx) => {
        await tx
          .delete(groupMemberTable)
          .where(and(eq(groupMemberTable.groupId, groupId), eq(groupMemberTable.studentId, leoCard)));
        await app.events["group.memberRemoved"](
          { type: "group.memberRemoved", actorId: null, groupId, studentId: leoCard },
          tx,
        );
      });

      expect(await refusal(send(app.as(leo), chatId, "Still here?"))).toBe(ChatErrorCode.NotFound);
      expect(await readTitles(leo)).toEqual(["tutor (account)"]);
    });

    it("ends for a disconnected student and returns with the same history", async () => {
      const chatId = await openDirectChat();
      await createGroup(miaCard);
      await send(app.as(mia), chatId, "Hello");
      const setDisconnected = (disconnectedAt: Date | null, event: "student.connected" | "student.disconnected") =>
        app.database.db.transaction(async (tx) => {
          await tx.update(studentTable).set({ disconnectedAt }).where(eq(studentTable.id, miaCard));
          await app.events[event]({ type: event, actorId: null, studentId: miaCard }, tx);
        });

      await setDisconnected(new Date(), "student.disconnected");
      expect(await readTitles(mia)).toEqual([]);
      expect(await readTexts(tutor, chatId)).toEqual(["Hello"]);

      await setDisconnected(null, "student.connected");
      expect(await readTexts(mia, chatId)).toEqual(["Hello"]);
    });

    it("does not mark messages sent while the student was disconnected as read", async () => {
      const chatId = await openDirectChat();
      const hello = await send(app.as(tutor), chatId, "Hello");
      await app.as(mia).markRead({ id: chatId, position: hello.position });

      await app.database.db.transaction(async (tx) => {
        await tx.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, miaCard));
        await app.events["student.disconnected"](
          { type: "student.disconnected", actorId: null, studentId: miaCard },
          tx,
        );
      });
      await send(app.as(tutor), chatId, "While you were away");
      await app.database.db.transaction(async (tx) => {
        await tx.update(studentTable).set({ disconnectedAt: null }).where(eq(studentTable.id, miaCard));
        await app.events["student.connected"]({ type: "student.connected", actorId: null, studentId: miaCard }, tx);
      });

      expect(await readUnread(mia, chatId)).toBe(1);
      expect((await app.as(tutor).get({ id: chatId })).readPosition).toBe(hello.position);
    });

    it("ends when the card loses its account, including group chats", async () => {
      await connect(miaCard, mia);
      await createGroup(miaCard);
      const directId = await findChat(mia, ChatKind.Direct);
      const groupId = await findChat(mia, ChatKind.Group);

      await app.database.db.transaction(async (tx) => {
        await tx.update(studentTable).set({ userId: null }).where(eq(studentTable.id, miaCard));
        await app.events["student.connected"]({ type: "student.connected", actorId: null, studentId: miaCard }, tx);
      });

      expect(await readTitles(mia)).toEqual([]);
      expect(await refusal(app.as(mia).messages({ id: directId }))).toBe(ChatErrorCode.NotFound);
      expect(await refusal(app.as(mia).messages({ id: groupId }))).toBe(ChatErrorCode.NotFound);
      expect(await readTitles(tutor)).toEqual(["English", "Mia (card)"]);
    });

    it("ends the previous card's chats when the same account connects to another card", async () => {
      const oldDirectId = await openDirectChat();
      await createGroup(miaCard);
      const oldGroupId = await findChat(mia, ChatKind.Group);
      await send(app.as(tutor), oldDirectId, "Old card");

      const nextCard = randomUUID();
      await app.database.db.insert(studentTable).values({
        id: nextCard,
        tutorId: tutor.userId,
        name: "Mia next",
        currency: "EUR",
      });
      await app.database.db.transaction(async (tx) => {
        await tx.update(studentTable).set({ disconnectedAt: new Date() }).where(eq(studentTable.id, miaCard));
        await app.events["student.disconnected"](
          { type: "student.disconnected", actorId: null, studentId: miaCard },
          tx,
        );
      });
      await app.database.db.transaction(async (tx) => {
        await tx.update(studentTable).set({ userId: null }).where(eq(studentTable.id, miaCard));
        await tx.update(studentTable).set({ userId: mia.userId }).where(eq(studentTable.id, nextCard));
        await app.events["student.connected"]({ type: "student.connected", actorId: null, studentId: nextCard }, tx);
      });

      expect(await refusal(app.as(mia).messages({ id: oldDirectId }))).toBe(ChatErrorCode.NotFound);
      expect(await refusal(app.as(mia).messages({ id: oldGroupId }))).toBe(ChatErrorCode.NotFound);
      expect(await readTexts(tutor, oldDirectId)).toEqual(["Old card"]);
      expect(await readTitles(mia)).toEqual(["tutor (account)"]);
    });

    it("hides the previous direct chat from another account connected to the same card", async () => {
      const chatId = await openDirectChat();
      await send(app.as(tutor), chatId, "For Mia");
      await send(app.as(mia), chatId, "From Mia");

      await app.database.db.transaction(async (tx) => {
        await tx.update(studentTable).set({ userId: nina.userId }).where(eq(studentTable.id, miaCard));
        await app.events["student.connected"]({ type: "student.connected", actorId: null, studentId: miaCard }, tx);
      });

      expect(await refusal(app.as(mia).messages({ id: chatId }))).toBe(ChatErrorCode.NotFound);
      expect(await readTexts(nina, chatId)).toEqual([]);
      expect(await readTexts(tutor, chatId)).toEqual(["From Mia", "For Mia"]);

      await send(app.as(tutor), chatId, "For Nina");
      expect(await readTexts(nina, chatId)).toEqual(["For Nina"]);
    });

    it("lets an archived student only read, the tutor can still write", async () => {
      const chatId = await openDirectChat();
      await app.database.db.update(studentTable).set({ archivedAt: new Date() }).where(eq(studentTable.id, miaCard));

      await send(app.as(tutor), chatId, "Come back any time");

      expect(await refusal(send(app.as(mia), chatId, "Thanks"))).toBe(ChatErrorCode.ReadOnly);
      expect(await readTexts(mia, chatId)).toEqual(["Come back any time"]);
      expect(await app.as(mia).get({ id: chatId })).toMatchObject({ canWrite: false });
      expect(await app.as(tutor).get({ id: chatId })).toMatchObject({ canWrite: true });
    });

    it("lets an archived student read only past group messages", async () => {
      await connect(miaCard, mia);
      await createGroup(miaCard);
      const chatId = await findChat(mia, ChatKind.Group);
      await send(app.as(tutor), chatId, "Before archive");

      await app.database.db.transaction(async (tx) => {
        await tx.update(studentTable).set({ archivedAt: new Date() }).where(eq(studentTable.id, miaCard));
        await app.events["student.archived"]({ type: "student.archived", actorId: null, studentId: miaCard }, tx);
      });
      await send(app.as(tutor), chatId, "After archive");

      expect(await readTexts(mia, chatId)).toEqual(["Before archive"]);
      expect(await readTexts(tutor, chatId)).toEqual(["After archive", "Before archive"]);
      expect(await refusal(send(app.as(mia), chatId, "Thanks"))).toBe(ChatErrorCode.ReadOnly);

      await app.as(mia).markRead({ id: chatId, position: Number.MAX_SAFE_INTEGER });
      await app.database.db.update(studentTable).set({ archivedAt: null }).where(eq(studentTable.id, miaCard));
      expect(await readUnread(mia, chatId)).toBe(1);
    });
  });
});
