import { randomUUID } from "node:crypto";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type { CreateStudentInputType, StudentDtoType } from "@workspace/contract/student/student.schema";
import { toStudentDto } from "#src/module/student/application/mapper/student.mapper";
import type { StudentRepositoryType, TutorSettingsPortType } from "#src/module/student/application/port/student.port";
import type { StudentType } from "#src/module/student/domain/student.entity";

export class CreateStudentUseCase {
  constructor(
    private readonly students: StudentRepositoryType,
    private readonly settings: TutorSettingsPortType,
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
      currency: input.currency ?? (await this.settings.getTutorSettings(workspace.userId)).currency,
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
}
