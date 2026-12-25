import type { ChatDirectoryType } from "#src/module/chat/application/port/chat.port";
import type { ChatType } from "#src/module/chat/domain/chat.entity";

/** A tutor sees the name from the student's card, a student sees the tutor, and everyone sees the group. */
export async function readChatTitles(
  directory: ChatDirectoryType,
  { chats, viewerId }: { chats: ChatType[]; viewerId: string },
): Promise<Map<string, string>> {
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
      if (groupId !== null) {
        return [id, groups.get(groupId) ?? ""];
      }
      const tutor = tutors.find(({ userId }) => userId === tutorId);
      return [id, (isTaught(chat) ? tutor?.name : students.get(studentId ?? "")) ?? ""];
    }),
  );
}
