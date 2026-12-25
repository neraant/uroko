import type { DbClientType } from "@workspace/database/client";
import { lessonTable } from "@workspace/database/schema/lesson.schema";
import {
  recordingChunkTable,
  recordingSegmentTable,
  recordingTable,
} from "@workspace/database/schema/recording.schema";
import { eq, sum } from "drizzle-orm";

export class RecordingSpaceDrizzleRepository {
  constructor(private readonly db: DbClientType) {}

  async getUsedBytes(tutorId: string): Promise<number> {
    const segments = this.db
      .select({ bytes: sum(recordingSegmentTable.fileSize).mapWith(Number) })
      .from(recordingSegmentTable)
      .innerJoin(recordingTable, eq(recordingTable.id, recordingSegmentTable.recordingId))
      .innerJoin(lessonTable, eq(lessonTable.id, recordingTable.lessonId))
      .where(eq(lessonTable.tutorId, tutorId));
    const chunks = this.db
      .select({ bytes: sum(recordingChunkTable.size).mapWith(Number) })
      .from(recordingChunkTable)
      .innerJoin(recordingSegmentTable, eq(recordingSegmentTable.id, recordingChunkTable.segmentId))
      .innerJoin(recordingTable, eq(recordingTable.id, recordingSegmentTable.recordingId))
      .innerJoin(lessonTable, eq(lessonTable.id, recordingTable.lessonId))
      .where(eq(lessonTable.tutorId, tutorId));

    const [[segmentTotal], [chunkTotal]] = await Promise.all([segments, chunks]);
    return (segmentTotal?.bytes ?? 0) + (chunkTotal?.bytes ?? 0);
  }
}
