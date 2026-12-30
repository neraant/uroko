import type { StudentOptionDtoType } from "@workspace/contract/student/student-option.schema";
import type { StudentCardType } from "#src/module/student/domain/student-relation";

export type StudentRelationRepositoryType = {
  find(id: string): Promise<StudentCardType | null>;
  findForUpdate(id: string): Promise<StudentCardType | null>;
  listOfTutor(tutorId: string, ids: string[]): Promise<StudentCardType[]>;
  listOfTutorWithAnyAccess(tutorId: string): Promise<StudentCardType[]>;
  listOfUser(userId: string): Promise<StudentCardType[]>;
  listOptions(tutorId: string): Promise<StudentOptionDtoType[]>;
};
