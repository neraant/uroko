import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { lessonContract } from "@workspace/contract/lesson/lesson.contract";
import type { CreateBusySlotUseCase } from "#src/module/lesson/application/create-busy-slot.use-case";
import type { DeleteBusySlotUseCase } from "#src/module/lesson/application/delete-busy-slot.use-case";
import type { FindOverlapsUseCase } from "#src/module/lesson/application/find-overlaps.use-case";
import type { ReadCalendarUseCase } from "#src/module/lesson/application/read-calendar.use-case";
import type { UpdateBusySlotUseCase } from "#src/module/lesson/application/update-busy-slot.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

type LessonUseCasesType = {
  findOverlaps: FindOverlapsUseCase;
  readCalendar: ReadCalendarUseCase;
  createBusySlot: CreateBusySlotUseCase;
  updateBusySlot: UpdateBusySlotUseCase;
  deleteBusySlot: DeleteBusySlotUseCase;
};

const os = implement(lessonContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);

export const createLessonRouter = ({
  findOverlaps,
  readCalendar,
  createBusySlot,
  updateBusySlot,
  deleteBusySlot,
}: LessonUseCasesType) =>
  os.router({
    findOverlaps: os.findOverlaps
      .use(requireWorkspaceRole(UserRole.Tutor))
      .handler(({ context, input }) => findOverlaps.execute(context.scope, input)),
    calendar: os.calendar
      .use(requireWorkspaceRole(UserRole.Tutor, UserRole.Student))
      .handler(({ context, input }) => readCalendar.execute(context.scope, input)),
    createBusySlot: os.createBusySlot
      .use(requireWorkspaceRole(UserRole.Tutor))
      .handler(({ context, input }) => createBusySlot.execute(context.scope, input)),
    updateBusySlot: os.updateBusySlot
      .use(requireWorkspaceRole(UserRole.Tutor))
      .handler(({ context, input }) => updateBusySlot.execute(context.scope, input)),
    deleteBusySlot: os.deleteBusySlot
      .use(requireWorkspaceRole(UserRole.Tutor))
      .handler(({ context, input }) => deleteBusySlot.execute(context.scope, input)),
  });
