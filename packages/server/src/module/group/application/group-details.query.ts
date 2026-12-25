import type {
  GroupDetailsRepositoryType,
  GroupStudentsPortType,
} from "#src/module/group/application/port/group-details.port";
import type { GroupDetailsType, GroupHeaderType } from "#src/module/group/domain/group-details";

export class GroupDetailsQuery {
  constructor(
    private readonly groups: GroupDetailsRepositoryType,
    private readonly getStudents: () => GroupStudentsPortType,
  ) {}

  /** For IDs from our own rows and events. Check an ID from a request with `findOfTutor`. */
  async find(id: string): Promise<GroupDetailsType | null> {
    const group = await this.groups.find(id);
    return group && this.addMembers(group);
  }

  async findOfTutor(tutorId: string, id: string): Promise<GroupDetailsType | null> {
    const group = await this.groups.find(id);
    return group?.tutorId === tutorId ? this.addMembers(group) : null;
  }

  async isMember(groupId: string, studentId: string): Promise<boolean> {
    return this.groups.isMember(groupId, studentId);
  }

  /** Names by ID, for IDs from our own rows. */
  async listNames(ids: string[]): Promise<Map<string, string>> {
    return new Map((await this.groups.listNames(ids)).map(({ id, name }) => [id, name]));
  }

  /** The groups the student is in now. */
  async listGroupIds(studentId: string): Promise<string[]> {
    return this.groups.listGroupIds(studentId);
  }

  private async addMembers(group: GroupHeaderType): Promise<GroupDetailsType> {
    const members = await this.groups.listMembers(group.id);
    const prices = new Map(members.map(({ studentId, lessonPrice }) => [studentId, lessonPrice]));
    const students = await this.getStudents().listOfTutor(group.tutorId, [...prices.keys()]);

    return {
      ...group,
      members: students.map(({ id, name, currency, isArchived }) => {
        const price = prices.get(id) ?? null;
        return { studentId: id, name, personalPrice: price === null ? null : { price, currency }, isArchived };
      }),
    };
  }
}
