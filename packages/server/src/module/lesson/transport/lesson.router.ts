import { implement } from "@orpc/server";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { lessonContract } from "@workspace/contract/lesson/lesson.contract";
import type { CancelLessonUseCase } from "#src/module/lesson/application/cancel-lesson.use-case";
import type { ChangeLessonUseCase } from "#src/module/lesson/application/change-lesson.use-case";
import type { CorrectStatusUseCase } from "#src/module/lesson/application/correct-status.use-case";
import type { CreateBusySlotUseCase } from "#src/module/lesson/application/create-busy-slot.use-case";
import type { CreateLessonUseCase } from "#src/module/lesson/application/create-lesson.use-case";
import type { CreateSeriesUseCase } from "#src/module/lesson/application/create-series.use-case";
import type { DeleteBusySlotUseCase } from "#src/module/lesson/application/delete-busy-slot.use-case";
import type { FindOverlapsUseCase } from "#src/module/lesson/application/find-overlaps.use-case";
import type { GetLessonDefaultsUseCase } from "#src/module/lesson/application/get-lesson-defaults.use-case";
import type { GetLessonUseCase } from "#src/module/lesson/application/get-lesson.use-case";
import type { GetNextLessonUseCase } from "#src/module/lesson/application/get-next-lesson.use-case";
import type { GetMaterialsUseCase } from "#src/module/lesson/application/get-materials.use-case";
import type { ListLessonsUseCase } from "#src/module/lesson/application/list-lessons.use-case";
import type { MarkAttendanceUseCase } from "#src/module/lesson/application/mark-attendance.use-case";
import type { MoveLessonUseCase } from "#src/module/lesson/application/move-lesson.use-case";
import type { ReadCalendarUseCase } from "#src/module/lesson/application/read-calendar.use-case";
import type { SaveMaterialsUseCase } from "#src/module/lesson/application/save-materials.use-case";
import type { SaveSummaryUseCase } from "#src/module/lesson/application/save-summary.use-case";
import type { SetMeetLinkUseCase } from "#src/module/lesson/application/set-meet-link.use-case";
import type { UpdateBusySlotUseCase } from "#src/module/lesson/application/update-busy-slot.use-case";
import {
  authedMiddleware,
  type RequestContextType,
  requestContextMiddleware,
  requireWorkspaceRole,
} from "#src/shared/orpc/orpc.middleware";

type LessonUseCasesType = {
  createLesson: CreateLessonUseCase;
  createSeries: CreateSeriesUseCase;
  changeLesson: ChangeLessonUseCase;
  listLessons: ListLessonsUseCase;
  getLesson: GetLessonUseCase;
  getNextLesson: GetNextLessonUseCase;
  getMaterials: GetMaterialsUseCase;
  saveMaterials: SaveMaterialsUseCase;
  getDefaults: GetLessonDefaultsUseCase;
  findOverlaps: FindOverlapsUseCase;
  moveLesson: MoveLessonUseCase;
  setMeetLink: SetMeetLinkUseCase;
  cancelLesson: CancelLessonUseCase;
  correctStatus: CorrectStatusUseCase;
  markAttendance: MarkAttendanceUseCase;
  saveSummary: SaveSummaryUseCase;
  readCalendar: ReadCalendarUseCase;
  createBusySlot: CreateBusySlotUseCase;
  updateBusySlot: UpdateBusySlotUseCase;
  deleteBusySlot: DeleteBusySlotUseCase;
};

const os = implement(lessonContract).$context<RequestContextType>().use(requestContextMiddleware).use(authedMiddleware);
const requireTutor = requireWorkspaceRole(UserRole.Tutor);
const requireStudent = requireWorkspaceRole(UserRole.Student);
const requireParticipant = requireWorkspaceRole(UserRole.Tutor, UserRole.Student);

export const createLessonRouter = (useCases: LessonUseCasesType) =>
  os.router({
    create: os.create
      .use(requireTutor)
      .handler(({ context, input }) => useCases.createLesson.execute(context.scope, input)),
    createSeries: os.createSeries
      .use(requireTutor)
      .handler(({ context, input }) => useCases.createSeries.execute(context.scope, input)),
    change: os.change
      .use(requireTutor)
      .handler(({ context, input }) => useCases.changeLesson.execute(context.scope, input)),
    list: os.list
      .use(requireParticipant)
      .handler(({ context, input }) => useCases.listLessons.execute(context.scope, input)),
    get: os.get
      .use(requireParticipant)
      .handler(({ context, input }) => useCases.getLesson.execute(context.scope, input)),
    next: os.next.use(requireStudent).handler(({ context }) => useCases.getNextLesson.execute(context.scope)),
    materials: os.materials
      .use(requireParticipant)
      .handler(({ context, input }) => useCases.getMaterials.execute(context.scope, input)),
    saveMaterials: os.saveMaterials
      .use(requireTutor)
      .handler(({ context, input }) => useCases.saveMaterials.execute(context.scope, input)),
    move: os.move.use(requireTutor).handler(({ context, input }) => useCases.moveLesson.execute(context.scope, input)),
    setMeetLink: os.setMeetLink
      .use(requireTutor)
      .handler(({ context, input }) => useCases.setMeetLink.execute(context.scope, input)),
    cancel: os.cancel
      .use(requireTutor)
      .handler(({ context, input }) => useCases.cancelLesson.execute(context.scope, input)),
    correctStatus: os.correctStatus
      .use(requireTutor)
      .handler(({ context, input }) => useCases.correctStatus.execute(context.scope, input)),
    markAttendance: os.markAttendance
      .use(requireTutor)
      .handler(({ context, input }) => useCases.markAttendance.execute(context.scope, input)),
    saveSummary: os.saveSummary
      .use(requireTutor)
      .handler(({ context, input }) => useCases.saveSummary.execute(context.scope, input)),
    defaults: os.defaults.use(requireTutor).handler(({ context }) => useCases.getDefaults.execute(context.scope)),
    findOverlaps: os.findOverlaps
      .use(requireTutor)
      .handler(({ context, input }) => useCases.findOverlaps.execute(context.scope, input)),
    calendar: os.calendar
      .use(requireParticipant)
      .handler(({ context, input }) => useCases.readCalendar.execute(context.scope, input)),
    createBusySlot: os.createBusySlot
      .use(requireTutor)
      .handler(({ context, input }) => useCases.createBusySlot.execute(context.scope, input)),
    updateBusySlot: os.updateBusySlot
      .use(requireTutor)
      .handler(({ context, input }) => useCases.updateBusySlot.execute(context.scope, input)),
    deleteBusySlot: os.deleteBusySlot
      .use(requireTutor)
      .handler(({ context, input }) => useCases.deleteBusySlot.execute(context.scope, input)),
  });
