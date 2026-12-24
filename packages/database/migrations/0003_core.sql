CREATE TYPE "public"."charge_kind" AS ENUM('lesson', 'manual', 'package');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('cash', 'card', 'transfer', 'other');--> statement-breakpoint
CREATE TYPE "public"."lesson_format" AS ENUM('uroko', 'meet', 'in_person');--> statement-breakpoint
CREATE TYPE "public"."lesson_status" AS ENUM('scheduled', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."reschedule_request_status" AS ENUM('pending', 'accepted', 'declined', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."locale" AS ENUM('en', 'ru');--> statement-breakpoint
CREATE TABLE "two_factor" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"verified" boolean DEFAULT true NOT NULL,
	"failed_verification_count" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "charge" (
	"id" uuid PRIMARY KEY NOT NULL,
	"student_id" uuid NOT NULL,
	"kind" charge_kind NOT NULL,
	"lesson_id" uuid,
	"package_id" uuid,
	"amount" bigint NOT NULL,
	"discount" bigint DEFAULT 0 NOT NULL,
	"currency" char(3) NOT NULL,
	"description" text,
	"charged_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "charge_lesson_student_unique" UNIQUE("lesson_id","student_id"),
	CONSTRAINT "charge_lesson_check" CHECK (("charge"."kind" = 'lesson') = ("charge"."lesson_id" IS NOT NULL)),
	CONSTRAINT "charge_package_check" CHECK (CASE "charge"."kind" WHEN 'package' THEN "charge"."package_id" IS NOT NULL WHEN 'manual' THEN "charge"."package_id" IS NULL ELSE "charge"."package_id" IS NULL OR "charge"."amount" = 0 END),
	CONSTRAINT "charge_amount_check" CHECK ("charge"."amount" >= 0),
	CONSTRAINT "charge_discount_check" CHECK ("charge"."discount" BETWEEN 0 AND "charge"."amount"),
	CONSTRAINT "charge_currency_check" CHECK ("charge"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE TABLE "lesson_package" (
	"id" uuid PRIMARY KEY NOT NULL,
	"student_id" uuid NOT NULL,
	"lesson_count" integer NOT NULL,
	"price" bigint NOT NULL,
	"currency" char(3) NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_package_lesson_count_check" CHECK ("lesson_package"."lesson_count" > 0),
	CONSTRAINT "lesson_package_price_check" CHECK ("lesson_package"."price" >= 0),
	CONSTRAINT "lesson_package_currency_check" CHECK ("lesson_package"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE TABLE "payment_revision" (
	"id" uuid PRIMARY KEY NOT NULL,
	"payment_id" uuid NOT NULL,
	"changed_by" text,
	"previous_amount" bigint NOT NULL,
	"previous_paid_on" date NOT NULL,
	"previous_method" "payment_method" NOT NULL,
	"previous_comment" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment" (
	"id" uuid PRIMARY KEY NOT NULL,
	"student_id" uuid NOT NULL,
	"amount" bigint NOT NULL,
	"currency" char(3) NOT NULL,
	"paid_on" date NOT NULL,
	"method" "payment_method" NOT NULL,
	"comment" text,
	"deleted_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_amount_check" CHECK ("payment"."amount" > 0),
	CONSTRAINT "payment_currency_check" CHECK ("payment"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE TABLE "group_member" (
	"group_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"lesson_price" bigint,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "group_member_group_id_student_id_pk" PRIMARY KEY("group_id","student_id"),
	CONSTRAINT "group_member_lesson_price_check" CHECK ("group_member"."lesson_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "group" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"name" text NOT NULL,
	"subject" text,
	"lesson_price" bigint NOT NULL,
	"currency" char(3) NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "group_currency_check" CHECK ("group"."currency" ~ '^[A-Z]{3}$'),
	CONSTRAINT "group_lesson_price_check" CHECK ("group"."lesson_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "busy_slot" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"starts_at" timestamp (3) with time zone NOT NULL,
	"ends_at" timestamp (3) with time zone NOT NULL,
	"title" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "busy_slot_time_check" CHECK ("busy_slot"."ends_at" > "busy_slot"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "lesson_participant" (
	"lesson_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"price" bigint NOT NULL,
	"discount" bigint DEFAULT 0 NOT NULL,
	"currency" char(3) NOT NULL,
	"is_present" boolean DEFAULT true NOT NULL,
	"is_charged" boolean DEFAULT true NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_participant_lesson_id_student_id_pk" PRIMARY KEY("lesson_id","student_id"),
	CONSTRAINT "lesson_participant_price_check" CHECK ("lesson_participant"."price" >= 0),
	CONSTRAINT "lesson_participant_discount_check" CHECK ("lesson_participant"."discount" BETWEEN 0 AND "lesson_participant"."price"),
	CONSTRAINT "lesson_participant_currency_check" CHECK ("lesson_participant"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE TABLE "lesson_series" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"student_id" uuid,
	"group_id" uuid,
	"interval_weeks" smallint NOT NULL,
	"iso_weekdays" smallint[] NOT NULL,
	"time_zone" text NOT NULL,
	"start_date" date NOT NULL,
	"start_time" time NOT NULL,
	"duration_minutes" integer NOT NULL,
	"end_date" date,
	"occurrence_count" integer,
	"generated_until" date NOT NULL,
	"format" "lesson_format" NOT NULL,
	"meet_url" text,
	"price" bigint NOT NULL,
	"currency" char(3) NOT NULL,
	"topic" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_series_audience_check" CHECK (num_nonnulls("lesson_series"."student_id", "lesson_series"."group_id") = 1),
	CONSTRAINT "lesson_series_interval_check" CHECK ("lesson_series"."interval_weeks" IN (1, 2)),
	CONSTRAINT "lesson_series_weekdays_check" CHECK (cardinality("lesson_series"."iso_weekdays") > 0 AND "lesson_series"."iso_weekdays" <@ '{1,2,3,4,5,6,7}'::smallint[]),
	CONSTRAINT "lesson_series_duration_check" CHECK ("lesson_series"."duration_minutes" > 0),
	CONSTRAINT "lesson_series_end_check" CHECK (num_nonnulls("lesson_series"."end_date", "lesson_series"."occurrence_count") <= 1),
	CONSTRAINT "lesson_series_occurrence_count_check" CHECK ("lesson_series"."occurrence_count" > 0),
	CONSTRAINT "lesson_series_price_check" CHECK ("lesson_series"."price" >= 0),
	CONSTRAINT "lesson_series_currency_check" CHECK ("lesson_series"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE TABLE "lesson" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"student_id" uuid,
	"group_id" uuid,
	"series_id" uuid,
	"series_date" date,
	"starts_at" timestamp (3) with time zone NOT NULL,
	"ends_at" timestamp (3) with time zone NOT NULL,
	"format" "lesson_format" NOT NULL,
	"meet_url" text,
	"status" "lesson_status" DEFAULT 'scheduled' NOT NULL,
	"cancel_reason" text,
	"topic" text,
	"plan" text,
	"summary" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_series_date_unique" UNIQUE("series_id","series_date"),
	CONSTRAINT "lesson_audience_check" CHECK (num_nonnulls("lesson"."student_id", "lesson"."group_id") = 1),
	CONSTRAINT "lesson_series_date_check" CHECK (num_nonnulls("lesson"."series_id", "lesson"."series_date") IN (0, 2)),
	CONSTRAINT "lesson_time_check" CHECK ("lesson"."ends_at" > "lesson"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "reschedule_request" (
	"id" uuid PRIMARY KEY NOT NULL,
	"lesson_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"proposed_starts_at" timestamp (3) with time zone NOT NULL,
	"comment" text,
	"status" "reschedule_request_status" DEFAULT 'pending' NOT NULL,
	"answered_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"locale" "locale" NOT NULL,
	"time_zone" text,
	"analytics_id" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tutor_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"currency" char(3) NOT NULL,
	"lesson_duration_minutes" integer DEFAULT 60 NOT NULL,
	"lesson_price" bigint,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tutor_settings_currency_check" CHECK ("tutor_settings"."currency" ~ '^[A-Z]{3}$'),
	CONSTRAINT "tutor_settings_lesson_duration_check" CHECK ("tutor_settings"."lesson_duration_minutes" > 0),
	CONSTRAINT "tutor_settings_lesson_price_check" CHECK ("tutor_settings"."lesson_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "invitation" (
	"id" uuid PRIMARY KEY NOT NULL,
	"student_id" uuid NOT NULL,
	"email" text,
	"token_hash" text NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"revoked_at" timestamp (3) with time zone,
	"accepted_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitation_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "student" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tutor_id" text NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"email" text,
	"phone" text,
	"subject" text,
	"level" text,
	"goal" text,
	"payer_name" text,
	"payer_email" text,
	"payer_phone" text,
	"notes" text,
	"lesson_price" bigint,
	"currency" char(3) NOT NULL,
	"archived_at" timestamp (3) with time zone,
	"disconnected_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_tutor_user_unique" UNIQUE("tutor_id","user_id"),
	CONSTRAINT "student_currency_check" CHECK ("student"."currency" ~ '^[A-Z]{3}$'),
	CONSTRAINT "student_lesson_price_check" CHECK ("student"."lesson_price" >= 0)
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "banned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "ban_reason" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "ban_expires" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "two_factor_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "last_seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "two_factor" ADD CONSTRAINT "two_factor_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charge" ADD CONSTRAINT "charge_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charge" ADD CONSTRAINT "charge_package_id_lesson_package_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."lesson_package"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charge" ADD CONSTRAINT "charge_participant_fk" FOREIGN KEY ("lesson_id","student_id") REFERENCES "public"."lesson_participant"("lesson_id","student_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_package" ADD CONSTRAINT "lesson_package_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_revision" ADD CONSTRAINT "payment_revision_payment_id_payment_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_revision" ADD CONSTRAINT "payment_revision_changed_by_user_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_member" ADD CONSTRAINT "group_member_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_member" ADD CONSTRAINT "group_member_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group" ADD CONSTRAINT "group_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "busy_slot" ADD CONSTRAINT "busy_slot_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_participant" ADD CONSTRAINT "lesson_participant_lesson_id_lesson_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lesson"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_participant" ADD CONSTRAINT "lesson_participant_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_series" ADD CONSTRAINT "lesson_series_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_series" ADD CONSTRAINT "lesson_series_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_series" ADD CONSTRAINT "lesson_series_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_group_id_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."group"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_series_id_lesson_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."lesson_series"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reschedule_request" ADD CONSTRAINT "reschedule_request_participant_fk" FOREIGN KEY ("lesson_id","student_id") REFERENCES "public"."lesson_participant"("lesson_id","student_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutor_settings" ADD CONSTRAINT "tutor_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student" ADD CONSTRAINT "student_tutor_id_user_id_fk" FOREIGN KEY ("tutor_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student" ADD CONSTRAINT "student_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "two_factor_user_id_idx" ON "two_factor" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "charge_package_sale_unique" ON "charge" USING btree ("package_id") WHERE "charge"."kind" = 'package';--> statement-breakpoint
CREATE INDEX "charge_student_charged_at_idx" ON "charge" USING btree ("student_id","charged_at");--> statement-breakpoint
CREATE INDEX "charge_package_id_idx" ON "charge" USING btree ("package_id");--> statement-breakpoint
CREATE INDEX "lesson_package_student_created_at_idx" ON "lesson_package" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE INDEX "payment_revision_payment_created_at_idx" ON "payment_revision" USING btree ("payment_id","created_at");--> statement-breakpoint
CREATE INDEX "payment_student_paid_on_idx" ON "payment" USING btree ("student_id","paid_on");--> statement-breakpoint
CREATE INDEX "group_member_student_id_idx" ON "group_member" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "group_tutor_id_idx" ON "group" USING btree ("tutor_id");--> statement-breakpoint
CREATE INDEX "busy_slot_tutor_starts_at_idx" ON "busy_slot" USING btree ("tutor_id","starts_at");--> statement-breakpoint
CREATE INDEX "lesson_participant_student_id_idx" ON "lesson_participant" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "lesson_series_tutor_id_idx" ON "lesson_series" USING btree ("tutor_id");--> statement-breakpoint
CREATE INDEX "lesson_series_student_id_idx" ON "lesson_series" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "lesson_series_group_id_idx" ON "lesson_series" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "lesson_tutor_starts_at_idx" ON "lesson" USING btree ("tutor_id","starts_at");--> statement-breakpoint
CREATE INDEX "lesson_student_id_idx" ON "lesson" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "lesson_group_id_idx" ON "lesson" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "lesson_scheduled_starts_at_idx" ON "lesson" USING btree ("starts_at") WHERE "lesson"."status" = 'scheduled';--> statement-breakpoint
CREATE INDEX "lesson_scheduled_ends_at_idx" ON "lesson" USING btree ("ends_at") WHERE "lesson"."status" = 'scheduled';--> statement-breakpoint
CREATE INDEX "reschedule_request_participant_idx" ON "reschedule_request" USING btree ("lesson_id","student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reschedule_request_pending_unique" ON "reschedule_request" USING btree ("lesson_id","student_id") WHERE "reschedule_request"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "invitation_student_id_idx" ON "invitation" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invitation_open_student_unique" ON "invitation" USING btree ("student_id") WHERE "invitation"."revoked_at" IS NULL AND "invitation"."accepted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "student_user_id_idx" ON "student" USING btree ("user_id");--> statement-breakpoint
UPDATE "user" SET "role" = 'tutor' WHERE "role" = 'user';--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_role_check" CHECK ("user"."role" IN ('tutor', 'student', 'admin'));