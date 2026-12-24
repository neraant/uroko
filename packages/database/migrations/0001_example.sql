CREATE TABLE "example" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "example_owner_title_unique" UNIQUE("owner_id","title")
);
--> statement-breakpoint
ALTER TABLE "example" ADD CONSTRAINT "example_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;