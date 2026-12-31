export type ChatType = {
  id: string;
  tutorId: string;
  studentId: string | null;
  groupId: string | null;
};

export type MessageType = {
  id: string;
  chatId: string;
  position: number;
  authorId: string | null;
  text: string;
  createdAt: Date;
};

export type MessageWindowType = { since?: Date; until?: Date };

export const isInWindow = (
  { createdAt }: Pick<MessageType, "createdAt">,
  { since, until }: MessageWindowType,
): boolean => (since === undefined || createdAt >= since) && (until === undefined || createdAt <= until);
