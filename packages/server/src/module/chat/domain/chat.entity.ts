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
