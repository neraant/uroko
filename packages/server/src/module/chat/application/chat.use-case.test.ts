import { randomUUID } from "node:crypto";
import { type ActorType, UserRole } from "@workspace/contract/auth/auth.schema";
import { ChatErrorCode } from "@workspace/contract/chat/chat.error-code";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import { userTable } from "@workspace/database/schema/auth.schema";
import { chatTable } from "@workspace/database/schema/chat.schema";
import { groupTable } from "@workspace/database/schema/group.schema";
import { studentTable } from "@workspace/database/schema/student.schema";
import { createTestDatabase } from "@workspace/database/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ChatMembershipService } from "#src/module/chat/application/chat-membership.service";
import { ListMessagesUseCase } from "#src/module/chat/application/list-messages.use-case";
import { MarkChatReadUseCase } from "#src/module/chat/application/mark-chat-read.use-case";
import { SendMessageUseCase } from "#src/module/chat/application/send-message.use-case";
import { ChatDrizzleRepository, createChatTransaction } from "#src/module/chat/infrastructure/chat.drizzle.repository";
import { ChatMembershipDrizzleRepository } from "#src/module/chat/infrastructure/chat-membership.drizzle.repository";
import { MessageDrizzleRepository } from "#src/module/chat/infrastructure/message.drizzle.repository";
import { NotFoundError } from "#src/shared/error/app.error";

const toActor = (userId: string, role: ActorType["role"]): ActorType => ({
  userId,
  email: `${userId}@example.com`,
  name: userId,
  role,
});
const tutor = toActor("tutor", UserRole.Tutor);
const otherTutor = toActor("other-tutor", UserRole.Tutor);
const mia = toActor("mia", UserRole.Student);
const leo = toActor("leo", UserRole.Student);
const admin = toActor("admin", UserRole.Admin);
const toScope = (actor: ActorType, workspace = actor): ScopeType => ({ actor, workspace });

const GROUP_ID = randomUUID();
const MIA_CARD = { studentId: randomUUID(), tutorId: tutor.userId, userId: mia.userId, isConnected: true };
const LEO_CARD = { studentId: randomUUID(), tutorId: tutor.userId, userId: leo.userId, isConnected: true };

describe("chat", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let chats: ChatDrizzleRepository;
  let membership: ChatMembershipService;
  let sendMessage: SendMessageUseCase;
  let listMessages: ListMessagesUseCase;
  let markChatRead: MarkChatReadUseCase;

  beforeAll(async () => {
    database = await createTestDatabase();
    const { db } = database;
    await db.insert(userTable).values(
      [tutor, otherTutor, mia, leo, admin].map(({ userId, email, name, role }) => ({
        id: userId,
        email,
        name,
        role,
      })),
    );
    await db.insert(studentTable).values(
      [MIA_CARD, LEO_CARD].map(({ studentId, tutorId, userId }) => ({
        id: studentId,
        tutorId,
        userId,
        name: userId,
        currency: "EUR",
      })),
    );
    await db
      .insert(groupTable)
      .values({ id: GROUP_ID, tutorId: tutor.userId, name: "English", lessonPrice: 1500, currency: "EUR" });

    chats = new ChatDrizzleRepository(db);
    membership = new ChatMembershipService(new ChatMembershipDrizzleRepository(db));
    sendMessage = new SendMessageUseCase(createChatTransaction(db));
    listMessages = new ListMessagesUseCase(chats, new MessageDrizzleRepository(db));
    markChatRead = new MarkChatReadUseCase(chats);
  });

  beforeEach(async () => {
    await database.db.delete(chatTable);
  });

  afterAll(async () => {
    await database.drop();
  });

  const send = (scope: ScopeType, chatId: string, text: string, messageId: string = randomUUID()) =>
    sendMessage.execute(scope, { id: chatId, messageId, text });

  async function readTexts(scope: ScopeType, chatId: string): Promise<string[]> {
    const { items } = await listMessages.execute(scope, { id: chatId, limit: 100 });
    return items.map(({ text }) => text);
  }

  async function readUnread(user: ActorType): Promise<number[]> {
    return (await chats.listByMember(user.userId)).map(({ unreadCount }) => unreadCount);
  }

  async function openDirectChat(): Promise<string> {
    await membership.syncStudent({ ...MIA_CARD, groupIds: [] });
    const [chat] = await chats.listByMember(mia.userId);
    return chat?.id ?? "";
  }

  describe("sending", () => {
    it("shows a message to the other side, newest first", async () => {
      const chatId = await openDirectChat();

      await send(toScope(tutor), chatId, "Hello");
      await send(toScope(mia), chatId, "Hi");

      const { items } = await listMessages.execute(toScope(mia), { id: chatId, limit: 100 });
      expect(items.map(({ text, isOwn }) => ({ text, isOwn }))).toEqual([
        { text: "Hi", isOwn: true },
        { text: "Hello", isOwn: false },
      ]);
    });

    it("saves one message when it is sent again, also in parallel", async () => {
      const chatId = await openDirectChat();
      const messageId = randomUUID();

      const answers = await Promise.all(
        Array.from({ length: 5 }, () => send(toScope(mia), chatId, "Only once", messageId)),
      );
      answers.push(await send(toScope(mia), chatId, "Only once", messageId));

      expect(new Set(answers.map(({ position }) => position)).size).toBe(1);
      expect(await readTexts(toScope(tutor), chatId)).toEqual(["Only once"]);
    });

    it("does not give out someone else's message by its ID", async () => {
      const chatId = await openDirectChat();
      const messageId = randomUUID();
      await send(toScope(tutor), chatId, "From the tutor", messageId);

      await expect(send(toScope(mia), chatId, "Mine", messageId)).rejects.toMatchObject({
        code: ChatErrorCode.MessageIdTaken,
      });
    });

    it("saves messages of one chat in the order of their positions", async () => {
      const chatId = await openDirectChat();
      let release = () => {};
      const isReleased = new Promise<void>((resolve) => (release = resolve));
      let markLocked = () => {};
      const isLocked = new Promise<void>((resolve) => (markLocked = resolve));

      const slow = createChatTransaction(database.db)(async (repos) => {
        await repos.chats.lockForMember(chatId, tutor.userId);
        await repos.messages.insertOnce({ id: randomUUID(), chatId, authorId: tutor.userId, text: "First" });
        markLocked();
        await isReleased;
      });
      await isLocked;
      let hasSent = false;
      const fast = send(toScope(mia), chatId, "Second").then(() => (hasSent = true));
      await new Promise((resolve) => setTimeout(resolve, 200));

      expect(hasSent).toBe(false);
      release();
      await Promise.all([slow, fast]);
      expect(await readTexts(toScope(tutor), chatId)).toEqual(["Second", "First"]);
    });

    it("signs a message of an admin with the admin", async () => {
      const chatId = await openDirectChat();

      const sent = await send(toScope(admin, tutor), chatId, "From support");

      expect(sent).toMatchObject({ authorId: admin.userId, isOwn: false });
      expect(await readUnread(tutor)).toEqual([1]);
    });
  });

  it("pages through the history without gaps", async () => {
    const chatId = await openDirectChat();
    for (const text of ["1", "2", "3", "4", "5"]) {
      await send(toScope(tutor), chatId, text);
    }

    const pages: string[][] = [];
    let before: number | undefined;
    do {
      const page = await listMessages.execute(toScope(mia), { id: chatId, limit: 2, before });
      pages.push(page.items.map(({ text }) => text));
      before = page.nextBefore ?? undefined;
    } while (before !== undefined && pages.length < 10);

    expect(pages).toEqual([["5", "4"], ["3", "2"], ["1"]]);
  });

  describe("unread messages", () => {
    it("counts only messages of others after the last read one", async () => {
      const chatId = await openDirectChat();
      await send(toScope(tutor), chatId, "1");
      const second = await send(toScope(tutor), chatId, "2");
      await send(toScope(tutor), chatId, "3");
      await send(toScope(mia), chatId, "Mine");
      expect(await readUnread(mia)).toEqual([3]);

      await markChatRead.execute(toScope(mia), { id: chatId, position: second.position });

      expect(await readUnread(mia)).toEqual([1]);
      expect(await chats.findOthersReadPosition(chatId, tutor.userId)).toBe(second.position);
    });

    it("moves the read mark only forward and never past the newest message", async () => {
      const chatId = await openDirectChat();
      const first = await send(toScope(tutor), chatId, "1");

      await markChatRead.execute(toScope(mia), { id: chatId, position: Number.MAX_SAFE_INTEGER });
      await markChatRead.execute(toScope(mia), { id: chatId, position: 0 });
      expect(await chats.findOthersReadPosition(chatId, tutor.userId)).toBe(first.position);

      await send(toScope(tutor), chatId, "2");
      expect(await readUnread(mia)).toEqual([1]);
    });

    it("stay unread when an admin opens the chat", async () => {
      const chatId = await openDirectChat();
      const { position } = await send(toScope(tutor), chatId, "Hello");

      await markChatRead.execute(toScope(admin, mia), { id: chatId, position });

      expect(await readUnread(mia)).toEqual([1]);
    });
  });

  it("lists the chats by the latest message", async () => {
    await membership.syncStudent({ ...MIA_CARD, groupIds: [] });
    await membership.syncStudent({ ...LEO_CARD, groupIds: [] });
    const [withMia, withLeo] = await Promise.all(
      [mia, leo].map(async ({ userId }) => (await chats.listByMember(userId))[0]?.id ?? ""),
    );
    const readOrder = async () => (await chats.listByMember(tutor.userId)).map(({ id }) => id);

    await send(toScope(leo), withLeo ?? "", "Hi");
    await send(toScope(mia), withMia ?? "", "Hi");
    expect(await readOrder()).toEqual([withMia, withLeo]);

    await send(toScope(tutor), withLeo ?? "", "Hello");
    expect(await readOrder()).toEqual([withLeo, withMia]);
  });

  describe("access", () => {
    it("is closed for an outsider in the same way as for a missing chat", async () => {
      const chatId = await openDirectChat();
      await send(toScope(tutor), chatId, "Private");

      for (const outsider of [toScope(leo), toScope(otherTutor), toScope(admin), toScope(admin, leo)]) {
        for (const id of [chatId, randomUUID()]) {
          await expect(listMessages.execute(outsider, { id, limit: 10 })).rejects.toThrow(NotFoundError);
          await expect(send(outsider, id, "Let me in")).rejects.toMatchObject({ code: ChatErrorCode.NotFound });
          await expect(markChatRead.execute(outsider, { id, position: 1 })).rejects.toThrow(NotFoundError);
        }
      }
    });

    it("gives a new group member the whole history without unread messages", async () => {
      const chatId = await membership.openGroupChat({ tutorId: tutor.userId, groupId: GROUP_ID });
      await send(toScope(tutor), chatId, "Before Leo");

      await membership.syncStudent({ ...LEO_CARD, groupIds: [GROUP_ID] });

      expect(await readTexts(toScope(leo), chatId)).toEqual(["Before Leo"]);
      expect(await readUnread(leo)).toEqual([0, 0]);
    });

    it("ends for a member who left the group, the direct chat stays", async () => {
      const chatId = await membership.openGroupChat({ tutorId: tutor.userId, groupId: GROUP_ID });
      await membership.syncStudent({ ...LEO_CARD, groupIds: [GROUP_ID] });

      await membership.syncStudent({ ...LEO_CARD, groupIds: [] });

      await expect(send(toScope(leo), chatId, "Still here?")).rejects.toThrow(NotFoundError);
      expect(await chats.listByMember(leo.userId)).toMatchObject([{ studentId: LEO_CARD.studentId }]);
    });

    it("ends for a disconnected student and returns with the same history", async () => {
      const chatId = await openDirectChat();
      await send(toScope(mia), chatId, "Hello");

      await membership.syncStudent({ ...MIA_CARD, isConnected: false, groupIds: [GROUP_ID] });
      expect(await chats.listByMember(mia.userId)).toEqual([]);
      expect(await readTexts(toScope(tutor), chatId)).toEqual(["Hello"]);

      await membership.syncStudent({ ...MIA_CARD, groupIds: [] });
      expect(await readTexts(toScope(mia), chatId)).toEqual(["Hello"]);
    });
  });
});
