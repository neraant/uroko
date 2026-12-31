type EventDataType = {
  "student.connected": { studentId: string };
  "student.disconnected": { studentId: string };
  "student.archived": { studentId: string };
  "student.restored": { studentId: string };
  "group.created": { groupId: string };
  "group.memberAdded": { groupId: string; studentId: string };
  "group.memberRemoved": { groupId: string; studentId: string };
  "lesson.changed": { lessonId: string };
  "lesson.placeChanged": { lessonId: string };
  "lesson.cancelled": { lessonId: string };
  "lesson.completed": { lessonId: string };
  "lesson.corrected": { lessonId: string };
  "user.blocked": { userId: string };
};

export type AppEventNameType = keyof EventDataType;

export type AppEventType<TName extends AppEventNameType = AppEventNameType> = {
  [Name in TName]: { type: Name; actorId: string | null } & EventDataType[Name];
}[TName];
