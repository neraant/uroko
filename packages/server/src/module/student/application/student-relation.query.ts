import type { StudentRelationRepositoryType } from "#src/module/student/application/port/student-relation.port";
import { StudentAccess, type StudentRelationType, toRelation } from "#src/module/student/domain/student-relation";

export class StudentRelationQuery {
  constructor(private readonly students: StudentRelationRepositoryType) {}

  /** For IDs from our own rows and events. Check an ID from a request with `listOfTutor` or `listOfUser`. */
  async find(id: string): Promise<StudentRelationType | null> {
    const card = await this.students.find(id);
    return card && toRelation(card);
  }

  async findForUpdate(id: string): Promise<StudentRelationType | null> {
    const card = await this.students.findForUpdate(id);
    return card && toRelation(card);
  }

  async listOfTutor(tutorId: string, ids: string[]): Promise<StudentRelationType[]> {
    return (await this.students.listOfTutor(tutorId, ids)).map(toRelation);
  }

  /** Archived and disconnected students too. */
  async listAllOfTutor(tutorId: string): Promise<StudentRelationType[]> {
    return (await this.students.listAllOfTutor(tutorId)).map(toRelation);
  }

  async listOfUser(userId: string): Promise<StudentRelationType[]> {
    return (await this.students.listOfUser(userId))
      .map(toRelation)
      .filter(({ access }) => access !== StudentAccess.Disconnected);
  }
}
