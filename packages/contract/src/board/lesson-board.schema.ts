import { z } from "zod";
import { boardIdInputSchema, boardIdSchema } from "#src/board/board.schema";
import { ChannelKind, type ChannelType } from "#src/shared/realtime.schema";

export const listLessonBoardsInputSchema = z.object({ lessonId: z.uuid() });
export type ListLessonBoardsInputType = z.infer<typeof listLessonBoardsInputSchema>;

export const lessonBoardInputSchema = boardIdInputSchema.extend({ lessonId: z.uuid() });
export type LessonBoardInputType = z.infer<typeof lessonBoardInputSchema>;

export const updateLessonBoardInputSchema = lessonBoardInputSchema
  .extend({ isOpenToStudents: z.boolean().optional(), isDrawableAfterLesson: z.boolean().optional() })
  .refine(
    ({ isOpenToStudents, isDrawableAfterLesson }) =>
      isOpenToStudents !== undefined || isDrawableAfterLesson !== undefined,
  );
export type UpdateLessonBoardInputType = z.infer<typeof updateLessonBoardInputSchema>;

export const lessonBoardDtoSchema = z.object({
  id: boardIdSchema,
  name: z.string(),
  isOpenToStudents: z.boolean(),
  isDrawableAfterLesson: z.boolean(),
  isDrawingEnabled: z.boolean(),
});
export type LessonBoardDtoType = z.infer<typeof lessonBoardDtoSchema>;

export const lessonBoardsDtoSchema = z.object({
  isTutor: z.boolean(),
  isLessonOver: z.boolean(),
  boards: z.array(lessonBoardDtoSchema),
});
export type LessonBoardsDtoType = z.infer<typeof lessonBoardsDtoSchema>;

export const boardDrawingDtoSchema = z.object({
  isEnabled: z.boolean(),
  students: z.array(z.object({ id: z.uuid(), name: z.string(), canDraw: z.boolean() })),
});
export type BoardDrawingDtoType = z.infer<typeof boardDrawingDtoSchema>;

export const setBoardDrawingInputSchema = boardIdInputSchema.extend({ isEnabled: z.boolean() });
export type SetBoardDrawingInputType = z.infer<typeof setBoardDrawingInputSchema>;

export const setStudentDrawingInputSchema = boardIdInputSchema.extend({ studentId: z.uuid(), canDraw: z.boolean() });
export type SetStudentDrawingInputType = z.infer<typeof setStudentDrawingInputSchema>;

export const getLessonChannel = (lessonId: string): ChannelType => `${ChannelKind.Lesson}:${lessonId}`;

export const LESSON_BOARDS_CHANGED_EVENT = "board.lessonBoardsChanged";
export const BOARD_RIGHTS_CHANGED_EVENT = "board.rightsChanged";
