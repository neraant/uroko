import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, moment, updatedAt } from "#src/columns";
import { lessonTable } from "#src/schema/lesson.schema";

export const recordingStatusEnum = pgEnum("recording_status", ["recording", "assembling", "ready", "failed"]);

export const recordingTable = pgTable(
  "recording",
  {
    id: uuid("id").primaryKey(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessonTable.id, { onDelete: "cascade" }),
    status: recordingStatusEnum("status").notNull().default("recording"),
    isIncomplete: boolean("is_incomplete").notNull().default(false),
    error: text("error"),
    isOpenToStudents: boolean("is_open_to_students").notNull().default(false),
    durationMs: integer("duration_ms"),
    expiresAt: moment("expires_at"),
    createdAt,
    updatedAt,
  },
  (table) => [
    index("recording_lesson_id_idx").on(table.lessonId),
    uniqueIndex("recording_active_lesson_unique")
      .on(table.lessonId)
      .where(sql`${table.status} = 'recording'`),
    index("recording_expires_at_idx").on(table.expiresAt),
    check("recording_ready_check", sql`${table.status} <> 'ready' OR ${table.expiresAt} IS NOT NULL`),
    check("recording_duration_check", sql`${table.durationMs} >= 0`),
  ],
);

export const recordingSegmentTable = pgTable(
  "recording_segment",
  {
    id: uuid("id").primaryKey(),
    recordingId: uuid("recording_id")
      .notNull()
      .references(() => recordingTable.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    tabId: text("tab_id").notNull(),
    contentType: text("content_type").notNull(),
    durationMs: integer("duration_ms"),
    lastChunkNumber: integer("last_chunk_number"),
    lastChunkAt: moment("last_chunk_at"),
    uploadId: text("upload_id"),
    uploadKey: text("upload_key"),
    uploadedParts: jsonb("uploaded_parts").$type<{ partNumber: number; etag: string }[]>().notNull().default([]),
    nextChunkNumber: integer("next_chunk_number").notNull().default(1),
    nextChunkOffset: bigint("next_chunk_offset", { mode: "number" }).notNull().default(0),
    fileKey: text("file_key"),
    fileSize: bigint("file_size", { mode: "number" }),
    assembledAt: moment("assembled_at"),
    createdAt,
  },
  (table) => [
    unique("recording_segment_position_unique").on(table.recordingId, table.position),
    check("recording_segment_position_check", sql`${table.position} > 0`),
    check("recording_segment_duration_check", sql`${table.durationMs} >= 0`),
    check("recording_segment_last_chunk_number_check", sql`${table.lastChunkNumber} >= 0`),
    check("recording_segment_next_chunk_check", sql`${table.nextChunkNumber} > 0 AND ${table.nextChunkOffset} >= 0`),
    check("recording_segment_upload_check", sql`num_nonnulls(${table.uploadId}, ${table.uploadKey}) IN (0, 2)`),
    check(
      "recording_segment_file_check",
      sql`num_nonnulls(${table.fileKey}, ${table.fileSize}, ${table.assembledAt}) IN (0, 3)`,
    ),
  ],
);

export const recordingChunkTable = pgTable(
  "recording_chunk",
  {
    segmentId: uuid("segment_id")
      .notNull()
      .references(() => recordingSegmentTable.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    storageKey: text("storage_key").notNull(),
    size: integer("size").notNull(),
    durationMs: integer("duration_ms").notNull(),
    createdAt,
  },
  (table) => [
    primaryKey({ columns: [table.segmentId, table.number] }),
    check("recording_chunk_number_check", sql`${table.number} > 0`),
    check("recording_chunk_size_check", sql`${table.size} > 0`),
    check("recording_chunk_duration_check", sql`${table.durationMs} >= 0`),
  ],
);
