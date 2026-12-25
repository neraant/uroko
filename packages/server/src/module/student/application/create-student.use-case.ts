import { randomUUID } from "node:crypto";
import type { CurrencyType } from "@workspace/contract/shared/currency.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { CreateStudentInputType, StudentDtoType } from "@workspace/contract/student/student.schema";
import { toStudentDto } from "#src/module/student/application/mapper/student.mapper";
import type { ProfilePortType, StudentRepositoryType } from "#src/module/student/application/port/student.port";
import type { StudentType } from "#src/module/student/domain/student.entity";

const FALLBACK_CURRENCY: CurrencyType = "USD";

export class CreateStudentUseCase {
  constructor(
    private readonly students: StudentRepositoryType,
    private readonly profile: () => ProfilePortType,
  ) {}

  async execute({ workspace }: ScopeType, input: CreateStudentInputType): Promise<StudentDtoType> {
    const student: StudentType = {
      id: randomUUID(),
      tutorId: workspace.userId,
      userId: null,
      name: input.name,
      email: input.email ?? null,
      phone: input.phone ?? null,
      subject: input.subject ?? null,
      level: input.level ?? null,
      goal: input.goal ?? null,
      lessonPrice: input.lessonPrice ?? null,
      currency: input.currency ?? (await this.findDefaultCurrency(workspace.userId)),
      payerName: input.payerName ?? null,
      payerEmail: input.payerEmail ?? null,
      payerPhone: input.payerPhone ?? null,
      notes: input.notes ?? null,
      archivedAt: null,
      disconnectedAt: null,
      createdAt: new Date(),
    };
    await this.students.insert(student);
    return toStudentDto(student);
  }

  private async findDefaultCurrency(tutorId: string): Promise<CurrencyType> {
    const defaults = await this.profile().findTutorDefaults(tutorId);
    return defaults?.currency ?? FALLBACK_CURRENCY;
  }
}
