CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE TYPE "public"."admin_log_access" AS ENUM('read', 'change');--> statement-breakpoint
CREATE TYPE "public"."file_status" AS ENUM('uploading', 'ready');--> statement-breakpoint
CREATE TYPE "public"."google_connection_status" AS ENUM('active', 'reconnect_needed');--> statement-breakpoint
CREATE TYPE "public"."google_meet_status" AS ENUM('creating', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."homework_verdict" AS ENUM('needs_changes', 'accepted');--> statement-breakpoint
CREATE TYPE "public"."homework_work_status" AS ENUM('assigned', 'submitted', 'needs_changes', 'accepted');--> statement-breakpoint
CREATE TYPE "public"."recording_status" AS ENUM('recording', 'assembling', 'ready', 'failed');--> statement-breakpoint
CREATE TABLE "admin_log" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" text NOT NULL,
	"admin_name" text NOT NULL,
	"workspace_id" text NOT NULL,
	"workspace_name" text NOT NULL,
	"access" "admin_log_access" NOT NULL,
	"procedure" text NOT NULL,
	"target_id" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "board_permission" (
	"board_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"can_draw" boolean NOT NULL,
	CONSTRAINT "board_permission_board_id_student_id_pk" PRIMARY KEY("board_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "board" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"work_id" uuid,
	"name" text NOT NULL,
	"is_template" boolean DEFAULT false NOT NULL,
	"is_drawing_enabled" boolean DEFAULT true NOT NULL,
	"state" "bytea",
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "board_work_id_unique" UNIQUE("work_id")
);
--> statement-breakpoint
CREATE TABLE "board_update" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "board_update_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"board_id" uuid NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lesson_board" (
	"lesson_id" uuid NOT NULL,
	"board_id" uuid NOT NULL,
	"is_open_to_students" boolean DEFAULT false NOT NULL,
	"is_drawable_after_lesson" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_board_lesson_id_board_id_pk" PRIMARY KEY("lesson_id","board_id")
);
--> statement-breakpoint
CREATE TABLE "call_removal" (
	"call_session_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "call_removal_call_session_id_user_id_pk" PRIMARY KEY("call_session_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "call_session" (
	"id" uuid PRIMARY KEY NOT NULL,
	"lesson_id" uuid NOT NULL,
	"started_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"tutor_left_at" timestamp (3) with time zone,
	"ended_at" timestamp (3) with time zone,
	CONSTRAINT "call_session_time_check" CHECK ("call_session"."ended_at" >= "call_session"."started_at")
);
--> statement-breakpoint
CREATE TABLE "chat_member" (
	"chat_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"last_read_position" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_member_chat_id_user_id_pk" PRIMARY KEY("chat_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "chat" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"student_id" uuid,
	"group_id" uuid,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_student_id_unique" UNIQUE("student_id"),
	CONSTRAINT "chat_group_id_unique" UNIQUE("group_id"),
	CONSTRAINT "chat_audience_check" CHECK (num_nonnulls("chat"."student_id", "chat"."group_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "message_link" (
	"message_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"url" text NOT NULL,
	CONSTRAINT "message_link_message_id_position_pk" PRIMARY KEY("message_id","position")
);
--> statement-breakpoint
CREATE TABLE "message" (
	"id" uuid PRIMARY KEY NOT NULL,
	"chat_id" uuid NOT NULL,
	"position" bigint GENERATED ALWAYS AS IDENTITY (sequence name "message_position_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"author_id" text,
	"text" text NOT NULL,
	"reply_to_id" uuid,
	"edited_at" timestamp (3) with time zone,
	"deleted_at" timestamp (3) with time zone,
	"pinned_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_chat_position_unique" UNIQUE("chat_id","position"),
	CONSTRAINT "message_deleted_check" CHECK ("message"."deleted_at" IS NULL OR ("message"."text" = '' AND "message"."pinned_at" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "file_link" (
	"id" uuid PRIMARY KEY NOT NULL,
	"file_id" uuid NOT NULL,
	"message_id" uuid,
	"lesson_id" uuid,
	"homework_id" uuid,
	"work_id" uuid,
	"version_id" uuid,
	"review_id" uuid,
	"board_id" uuid,
	"profile_user_id" text,
	"position" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "file_link_profile_unique" UNIQUE("profile_user_id"),
	CONSTRAINT "file_link_message_file_unique" UNIQUE("message_id","file_id"),
	CONSTRAINT "file_link_lesson_file_unique" UNIQUE("lesson_id","file_id"),
	CONSTRAINT "file_link_homework_file_unique" UNIQUE("homework_id","file_id"),
	CONSTRAINT "file_link_work_file_unique" UNIQUE("work_id","file_id"),
	CONSTRAINT "file_link_version_file_unique" UNIQUE("version_id","file_id"),
	CONSTRAINT "file_link_review_file_unique" UNIQUE("review_id","file_id"),
	CONSTRAINT "file_link_board_file_unique" UNIQUE("board_id","file_id"),
	CONSTRAINT "file_link_target_check" CHECK (num_nonnulls("file_link"."message_id", "file_link"."lesson_id", "file_link"."homework_id", "file_link"."work_id", "file_link"."version_id", "file_link"."review_id", "file_link"."board_id", "file_link"."profile_user_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "file" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"uploaded_by" text,
	"storage_key" text NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"size" bigint NOT NULL,
	"status" "file_status" DEFAULT 'uploading' NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "file_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "file_size_check" CHECK ("file"."size" >= 0)
);
--> statement-breakpoint
CREATE TABLE "google_connection" (
	"user_id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"encrypted_access_token" text NOT NULL,
	"encrypted_refresh_token" text NOT NULL,
	"access_token_expires_at" timestamp (3) with time zone NOT NULL,
	"calendar_id" text,
	"status" "google_connection_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "google_event" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"lesson_id" uuid,
	"calendar_id" text NOT NULL,
	"event_id" text NOT NULL,
	"meet_status" "google_meet_status",
	"synced_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "google_event_lesson_id_unique" UNIQUE("lesson_id"),
	CONSTRAINT "google_event_calendar_event_unique" UNIQUE("calendar_id","event_id")
);
--> statement-breakpoint
CREATE TABLE "homework_annotation" (
	"review_id" uuid NOT NULL,
	"file_id" uuid NOT NULL,
	"page" integer DEFAULT 1 NOT NULL,
	"layer" jsonb NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "homework_annotation_review_id_file_id_page_pk" PRIMARY KEY("review_id","file_id","page"),
	CONSTRAINT "homework_annotation_page_check" CHECK ("homework_annotation"."page" > 0)
);
--> statement-breakpoint
CREATE TABLE "homework_review" (
	"id" uuid PRIMARY KEY NOT NULL,
	"version_id" uuid NOT NULL,
	"reviewed_by" text,
	"comment" text,
	"grade" text,
	"verdict" "homework_verdict",
	"completed_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "homework_review_version_id_unique" UNIQUE("version_id"),
	CONSTRAINT "homework_review_completed_check" CHECK (num_nonnulls("homework_review"."verdict", "homework_review"."completed_at") IN (0, 2))
);
--> statement-breakpoint
CREATE TABLE "homework" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"is_template" boolean DEFAULT false NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"links" text[] DEFAULT '{}' NOT NULL,
	"board_id" uuid,
	"group_id" uuid,
	"lesson_id" uuid,
	"due_at" timestamp (3) with time zone,
	"assigned_at" timestamp (3) with time zone,
	"changed_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "homework_template_check" CHECK (NOT "homework"."is_template" OR num_nonnulls("homework"."group_id", "homework"."lesson_id", "homework"."due_at", "homework"."assigned_at") = 0),
	CONSTRAINT "homework_changed_check" CHECK ("homework"."changed_at" IS NULL OR "homework"."assigned_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "homework_version" (
	"id" uuid PRIMARY KEY NOT NULL,
	"work_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"text" text,
	"board_state" "bytea",
	"submitted_by" text,
	"submitted_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "homework_version_work_number_unique" UNIQUE("work_id","number"),
	CONSTRAINT "homework_version_number_check" CHECK ("homework_version"."number" > 0)
);
--> statement-breakpoint
CREATE TABLE "homework_work" (
	"id" uuid PRIMARY KEY NOT NULL,
	"homework_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"status" "homework_work_status" DEFAULT 'assigned' NOT NULL,
	"draft_text" text,
	"submitted_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "homework_work_homework_student_unique" UNIQUE("homework_id","student_id"),
	CONSTRAINT "homework_work_submitted_check" CHECK ("homework_work"."status" = 'assigned' OR "homework_work"."submitted_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "notification_preference" (
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"is_email_enabled" boolean NOT NULL,
	CONSTRAINT "notification_preference_user_id_type_pk" PRIMARY KEY("user_id","type")
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"student_id" uuid,
	"type" text NOT NULL,
	"data" jsonb NOT NULL,
	"unique_key" text NOT NULL,
	"read_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_user_key_unique" UNIQUE("user_id","unique_key")
);
--> statement-breakpoint
CREATE TABLE "outbox" (
	"id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"data" jsonb NOT NULL,
	"unique_key" text,
	"run_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"locked_until" timestamp (3) with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"completed_at" timestamp (3) with time zone,
	"failed_at" timestamp (3) with time zone,
	"last_error" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "outbox_unique_key_unique" UNIQUE("unique_key"),
	CONSTRAINT "outbox_attempts_check" CHECK ("outbox"."attempts" >= 0),
	CONSTRAINT "outbox_result_check" CHECK (num_nonnulls("outbox"."completed_at", "outbox"."failed_at") <= 1)
);
--> statement-breakpoint
CREATE TABLE "recording_chunk" (
	"segment_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"storage_key" text NOT NULL,
	"size" integer NOT NULL,
	"duration_ms" integer NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recording_chunk_segment_id_number_pk" PRIMARY KEY("segment_id","number"),
	CONSTRAINT "recording_chunk_number_check" CHECK ("recording_chunk"."number" > 0),
	CONSTRAINT "recording_chunk_size_check" CHECK ("recording_chunk"."size" > 0),
	CONSTRAINT "recording_chunk_duration_check" CHECK ("recording_chunk"."duration_ms" >= 0)
);
--> statement-breakpoint
CREATE TABLE "recording_segment" (
	"id" uuid PRIMARY KEY NOT NULL,
	"recording_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"tab_id" text NOT NULL,
	"content_type" text NOT NULL,
	"duration_ms" integer,
	"last_chunk_number" integer,
	"last_chunk_at" timestamp (3) with time zone,
	"upload_id" text,
	"upload_key" text,
	"uploaded_parts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"next_chunk_number" integer DEFAULT 1 NOT NULL,
	"next_chunk_offset" bigint DEFAULT 0 NOT NULL,
	"file_key" text,
	"file_size" bigint,
	"assembled_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recording_segment_position_unique" UNIQUE("recording_id","position"),
	CONSTRAINT "recording_segment_position_check" CHECK ("recording_segment"."position" > 0),
	CONSTRAINT "recording_segment_duration_check" CHECK ("recording_segment"."duration_ms" >= 0),
	CONSTRAINT "recording_segment_last_chunk_number_check" CHECK ("recording_segment"."last_chunk_number" >= 0),
	CONSTRAINT "recording_segment_next_chunk_check" CHECK ("recording_segment"."next_chunk_number" > 0 AND "recording_segment"."next_chunk_offset" >= 0),
	CONSTRAINT "recording_segment_upload_check" CHECK (num_nonnulls("recording_segment"."upload_id", "recording_segment"."upload_key") IN (0, 2)),
	CONSTRAINT "recording_segment_file_check" CHECK (num_nonnulls("recording_segment"."file_key", "recording_segment"."file_size", "recording_segment"."assembled_at") IN (0, 3))
);
--> statement-breakpoint
CREATE TABLE "recording" (
	"id" uuid PRIMARY KEY NOT NULL,
	"lesson_id" uuid NOT NULL,
	"status" "recording_status" DEFAULT 'recording' NOT NULL,
	"is_incomplete" boolean DEFAULT false NOT NULL,
	"error" text,
	"is_open_to_students" boolean DEFAULT false NOT NULL,
	"duration_ms" integer,
	"expires_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recording_ready_check" CHECK ("recording"."status" <> 'ready' OR "recording"."expires_at" IS NOT NULL),
	CONSTRAINT "recording_duration_check" CHECK ("recording"."duration_ms" >= 0)
);
--> statement-breakpoint
ALTER TABLE "board_permission" ADD CONSTRAINT "board_permission_board_id_board_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."board"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "board_permission" ADD CONSTRAINT "board_permission_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "board" ADD CONSTRAINT "board_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "board" ADD CONSTRAINT "board_work_id_homework_work_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."homework_work"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "board_update" ADD CONSTRAINT "board_update_board_id_board_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."board"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_board" ADD CONSTRAINT "lesson_board_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_board" ADD CONSTRAINT "lesson_board_board_id_board_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."board"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "call_removal" ADD CONSTRAINT "call_removal_call_session_id_call_session_id_fk" FOREIGN KEY ("call_session_id") REFERENCES "public"."call_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "call_removal" ADD CONSTRAINT "call_removal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "call_session" ADD CONSTRAINT "call_session_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_member" ADD CONSTRAINT "chat_member_chat_id_chat_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chat"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_member" ADD CONSTRAINT "chat_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat" ADD CONSTRAINT "chat_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat" ADD CONSTRAINT "chat_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat" ADD CONSTRAINT "chat_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_link" ADD CONSTRAINT "message_link_message_id_message_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."message"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message" ADD CONSTRAINT "message_chat_id_chat_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chat"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message" ADD CONSTRAINT "message_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message" ADD CONSTRAINT "message_reply_to_id_message_id_fk" FOREIGN KEY ("reply_to_id") REFERENCES "public"."message"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_file_id_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."file"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_message_id_message_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."message"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_homework_id_homework_id_fk" FOREIGN KEY ("homework_id") REFERENCES "public"."homework"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_work_id_homework_work_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."homework_work"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_version_id_homework_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."homework_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_review_id_homework_review_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."homework_review"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_board_id_board_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."board"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file_link" ADD CONSTRAINT "file_link_profile_user_id_profile_user_id_fk" FOREIGN KEY ("profile_user_id") REFERENCES "public"."profile"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file" ADD CONSTRAINT "file_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "file" ADD CONSTRAINT "file_uploaded_by_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "google_connection" ADD CONSTRAINT "google_connection_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "google_event" ADD CONSTRAINT "google_event_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "google_event" ADD CONSTRAINT "google_event_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_annotation" ADD CONSTRAINT "homework_annotation_review_id_homework_review_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."homework_review"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_annotation" ADD CONSTRAINT "homework_annotation_file_id_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."file"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_review" ADD CONSTRAINT "homework_review_version_id_homework_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."homework_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_review" ADD CONSTRAINT "homework_review_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework" ADD CONSTRAINT "homework_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework" ADD CONSTRAINT "homework_board_id_board_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."board"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework" ADD CONSTRAINT "homework_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework" ADD CONSTRAINT "homework_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_version" ADD CONSTRAINT "homework_version_work_id_homework_work_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."homework_work"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_version" ADD CONSTRAINT "homework_version_submitted_by_user_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_work" ADD CONSTRAINT "homework_work_homework_id_homework_id_fk" FOREIGN KEY ("homework_id") REFERENCES "public"."homework"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homework_work" ADD CONSTRAINT "homework_work_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD CONSTRAINT "notification_preference_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_chunk" ADD CONSTRAINT "recording_chunk_segment_id_recording_segment_id_fk" FOREIGN KEY ("segment_id") REFERENCES "public"."recording_segment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording_segment" ADD CONSTRAINT "recording_segment_recording_id_recording_id_fk" FOREIGN KEY ("recording_id") REFERENCES "public"."recording"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recording" ADD CONSTRAINT "recording_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_log_created_at_idx" ON "admin_log" USING btree ("created_at","id");--> statement-breakpoint
CREATE INDEX "admin_log_admin_created_at_idx" ON "admin_log" USING btree ("admin_id","created_at");--> statement-breakpoint
CREATE INDEX "admin_log_workspace_created_at_idx" ON "admin_log" USING btree ("workspace_id","created_at");--> statement-breakpoint
CREATE INDEX "board_permission_student_id_idx" ON "board_permission" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "board_tutor_updated_at_idx" ON "board" USING btree ("tutor_id","updated_at");--> statement-breakpoint
CREATE INDEX "board_update_board_id_idx" ON "board_update" USING btree ("board_id","id");--> statement-breakpoint
CREATE INDEX "lesson_board_board_id_idx" ON "lesson_board" USING btree ("board_id");--> statement-breakpoint
CREATE INDEX "call_removal_user_id_idx" ON "call_removal" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "call_session_lesson_id_idx" ON "call_session" USING btree ("lesson_id");--> statement-breakpoint
CREATE UNIQUE INDEX "call_session_active_lesson_unique" ON "call_session" USING btree ("lesson_id") WHERE "call_session"."ended_at" IS NULL;--> statement-breakpoint
CREATE INDEX "chat_member_user_id_idx" ON "chat_member" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "chat_tutor_id_idx" ON "chat" USING btree ("tutor_id");--> statement-breakpoint
CREATE INDEX "message_created_at_idx" ON "message" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "message_author_id_idx" ON "message" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "message_reply_to_id_idx" ON "message" USING btree ("reply_to_id");--> statement-breakpoint
CREATE INDEX "message_pinned_idx" ON "message" USING btree ("chat_id","pinned_at") WHERE "message"."pinned_at" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "message_text_trgm_idx" ON "message" USING gin ("text" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "file_link_file_id_idx" ON "file_link" USING btree ("file_id");--> statement-breakpoint
CREATE INDEX "file_owner_id_idx" ON "file" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "file_uploaded_by_idx" ON "file" USING btree ("uploaded_by");--> statement-breakpoint
CREATE INDEX "file_uploading_created_at_idx" ON "file" USING btree ("created_at") WHERE "file"."status" = 'uploading';--> statement-breakpoint
CREATE INDEX "file_name_trgm_idx" ON "file" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "google_event_tutor_id_idx" ON "google_event" USING btree ("tutor_id");--> statement-breakpoint
CREATE INDEX "homework_annotation_file_id_idx" ON "homework_annotation" USING btree ("file_id");--> statement-breakpoint
CREATE INDEX "homework_review_reviewed_by_idx" ON "homework_review" USING btree ("reviewed_by");--> statement-breakpoint
CREATE INDEX "homework_tutor_created_at_idx" ON "homework" USING btree ("tutor_id","created_at");--> statement-breakpoint
CREATE INDEX "homework_board_id_idx" ON "homework" USING btree ("board_id");--> statement-breakpoint
CREATE INDEX "homework_group_id_idx" ON "homework" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "homework_lesson_id_idx" ON "homework" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "homework_assigned_due_at_idx" ON "homework" USING btree ("due_at") WHERE "homework"."assigned_at" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "homework_version_submitted_by_idx" ON "homework_version" USING btree ("submitted_by");--> statement-breakpoint
CREATE INDEX "homework_work_student_id_idx" ON "homework_work" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "homework_work_submitted_at_idx" ON "homework_work" USING btree ("submitted_at") WHERE "homework_work"."status" = 'submitted';--> statement-breakpoint
CREATE INDEX "notification_user_created_at_idx" ON "notification" USING btree ("user_id","created_at","id");--> statement-breakpoint
CREATE INDEX "notification_student_id_idx" ON "notification" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "notification_unread_idx" ON "notification" USING btree ("user_id") WHERE "notification"."read_at" IS NULL;--> statement-breakpoint
CREATE INDEX "outbox_pending_run_at_idx" ON "outbox" USING btree ("run_at") WHERE "outbox"."completed_at" IS NULL AND "outbox"."failed_at" IS NULL;--> statement-breakpoint
CREATE INDEX "recording_lesson_id_idx" ON "recording" USING btree ("lesson_id");--> statement-breakpoint
CREATE UNIQUE INDEX "recording_active_lesson_unique" ON "recording" USING btree ("lesson_id") WHERE "recording"."status" = 'recording';--> statement-breakpoint
CREATE INDEX "recording_expires_at_idx" ON "recording" USING btree ("expires_at");