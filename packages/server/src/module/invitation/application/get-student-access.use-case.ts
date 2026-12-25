import type { StudentAccessDtoType, StudentIdInputType } from "@workspace/contract/invitation/invitation.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  InvitationRepositoryType,
  StudentPortType,
} from "#src/module/invitation/application/port/invitation.port";
import { assertOwnCard, type StudentAccessReader } from "#src/module/invitation/application/student-access.reader";

export class GetStudentAccessUseCase {
  constructor(
    private readonly students: Pick<StudentPortType, "findCard">,
    private readonly invitations: InvitationRepositoryType,
    private readonly access: StudentAccessReader,
  ) {}

  async execute(scope: ScopeType, { id }: StudentIdInputType): Promise<StudentAccessDtoType> {
    const card = assertOwnCard(scope, await this.students.findCard(id));
    return this.access.read(card, this.invitations, new Date());
  }
}
