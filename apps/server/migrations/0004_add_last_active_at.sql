-- Add last_active_at to user table for admin analytics

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "last_active_at" timestamp with time zone;

CREATE INDEX IF NOT EXISTS "user_last_active_at_idx" ON "user" USING btree ("last_active_at");
