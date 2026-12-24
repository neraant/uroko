CREATE FUNCTION "reject_admin_log_change"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'admin_log is append-only';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "admin_log_append_only"
BEFORE UPDATE OR DELETE OR TRUNCATE ON "admin_log"
FOR EACH STATEMENT EXECUTE FUNCTION "reject_admin_log_change"();
