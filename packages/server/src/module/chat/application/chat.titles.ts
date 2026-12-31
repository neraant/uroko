import type { ChatDirectoryType } from "#src/module/chat/application/port/chat.port";
import type { ChatType } from "#src/module/chat/domain/chat.entity";

type ChatTitleType = { title: string; tutorName: string | null };

export async function readChatTitles(
  directory: ChatDirectoryType,
  { chats, viewerId }: { chats: ChatType[]; viewerId: string },
): Promise<Map<string, ChatTitleType>> {
  const isTaught = ({ tutorId }: ChatType) => tutorId !== viewerId;
  const [students, groups, tutors] = await Promise.all([
    directory.findStudentNames(
      viewerId,
      chats.flatMap((chat) => (isTaught(chat) ? [] : (chat.studentId ?? []))),
    ),
    directory.findGroupNames(chats.flatMap(({ groupId }) => groupId ?? [])),
    directory.findUsers(chats.filter(isTaught).map(({ tutorId }) => tutorId)),
  ]);

  return new Map(
    chats.map((chat) => {
      const { id, groupId, studentId, tutorId } = chat;
      const tutorName = isTaught(chat) ? (tutors.find(({ userId }) => userId === tutorId)?.name ?? "") : null;
      const title = groupId === null ? (tutorName ?? students.get(studentId ?? "")) : groups.get(groupId);
      return [id, { title: title ?? "", tutorName }];
    }),
  );
}
