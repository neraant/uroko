import type { BillingPeriodType, PeriodTotalType } from "@workspace/contract/billing/overview.schema";
import type { ScopeType } from "@workspace/contract/shared/scope.schema";
import type {
  GetTimeZoneType,
  OverviewRepositoryType,
  TutorStudentsPortType,
} from "#src/module/billing/application/port/overview.port";
import { toZonedRange } from "#src/shared/time/zoned-day";

export class GetPeriodTotalsUseCase {
  constructor(
    private readonly overview: OverviewRepositoryType,
    private readonly students: TutorStudentsPortType,
    private readonly getTimeZone: GetTimeZoneType,
  ) {}

  async execute({ workspace }: ScopeType, period: BillingPeriodType): Promise<PeriodTotalType[]> {
    const [students, timeZone] = await Promise.all([
      this.students.listOfTutorWithAnyAccess(workspace.userId),
      this.getTimeZone(workspace.userId),
    ]);
    return this.overview.sumPeriod(
      students.map(({ id }) => id),
      period,
      toZonedRange(period, timeZone),
    );
  }
}
