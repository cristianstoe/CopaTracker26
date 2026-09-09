-- Repair production databases where 0001/0002 were recorded but payment columns were not applied.
-- This migration is intentionally idempotent and does not delete data.

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "plan_status" text DEFAULT 'free' NOT NULL;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "plan_expires_at" timestamp with time zone;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "subscription_id" integer;
ALTER TABLE "albums" ADD COLUMN IF NOT EXISTS "is_limited" boolean DEFAULT false NOT NULL;

CREATE TABLE IF NOT EXISTS "plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"price_cents" integer,
	"interval" text NOT NULL,
	"description" text,
	"features" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"mp_plan_id" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "slug" text;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "name" text;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "price_cents" integer;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "interval" text;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "description" text;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "features" jsonb DEFAULT '{}'::jsonb NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "mp_plan_id" text;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;

CREATE TABLE IF NOT EXISTS "subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"plan_id" integer NOT NULL,
	"mp_preapproval_id" text,
	"mp_plan_id" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"current_period_start" timestamp with time zone,
	"current_period_end" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"cancel_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "user_id" text;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "plan_id" integer;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "mp_preapproval_id" text;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "mp_plan_id" text;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "current_period_start" timestamp with time zone;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "current_period_end" timestamp with time zone;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "paid_at" timestamp with time zone;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "cancelled_at" timestamp with time zone;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "cancel_reason" text;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;

CREATE TABLE IF NOT EXISTS "payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"subscription_id" integer,
	"plan_id" integer NOT NULL,
	"mp_payment_id" text,
	"mp_order_id" text,
	"mp_preapproval_id" text,
	"mp_external_reference" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"currency" text DEFAULT 'BRL' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"payment_method" text,
	"payment_method_id" text,
	"installments" integer DEFAULT 1 NOT NULL,
	"raw_mp_response" jsonb,
	"processed_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"refunded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "user_id" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "subscription_id" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "plan_id" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "mp_payment_id" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "mp_order_id" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "mp_preapproval_id" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "mp_external_reference" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "idempotency_key" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "amount_cents" integer;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "currency" text DEFAULT 'BRL' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'pending' NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "payment_method" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "payment_method_id" text;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "installments" integer DEFAULT 1 NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "raw_mp_response" jsonb;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "processed_at" timestamp with time zone;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "paid_at" timestamp with time zone;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "refunded_at" timestamp with time zone;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "plans_slug_unique" ON "plans" USING btree ("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "payments_idempotency_key_unique" ON "payments" USING btree ("idempotency_key");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'payments_user_id_user_id_fk'
    ) THEN
        ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'payments_subscription_id_subscriptions_id_fk'
    ) THEN
        ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE no action ON UPDATE no action;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'payments_plan_id_plans_id_fk'
    ) THEN
        ALTER TABLE "payments" ADD CONSTRAINT "payments_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_user_id_user_id_fk'
    ) THEN
        ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_plan_id_plans_id_fk'
    ) THEN
        ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS "payments_user_id_idx" ON "payments" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "payments_mp_payment_id_idx" ON "payments" USING btree ("mp_payment_id");
CREATE INDEX IF NOT EXISTS "payments_mp_order_id_idx" ON "payments" USING btree ("mp_order_id");
CREATE INDEX IF NOT EXISTS "payments_mp_preapproval_id_idx" ON "payments" USING btree ("mp_preapproval_id");
CREATE INDEX IF NOT EXISTS "payments_external_ref_idx" ON "payments" USING btree ("mp_external_reference");
CREATE INDEX IF NOT EXISTS "payments_status_idx" ON "payments" USING btree ("status");
CREATE INDEX IF NOT EXISTS "subscriptions_user_id_idx" ON "subscriptions" USING btree ("user_id");
CREATE INDEX IF NOT EXISTS "subscriptions_status_idx" ON "subscriptions" USING btree ("status");
CREATE UNIQUE INDEX IF NOT EXISTS "subscriptions_active_user_idx" ON "subscriptions" USING btree ("user_id") WHERE "subscriptions"."status" = 'active';
CREATE INDEX IF NOT EXISTS "subscriptions_mp_preapproval_id_idx" ON "subscriptions" USING btree ("mp_preapproval_id");

INSERT INTO "plans" ("slug", "name", "price_cents", "interval", "description", "features", "is_active")
VALUES
	('free', 'Gratuito', NULL, 'one_time', '1 álbum compartilhado, limite de 325 figurinhas e até 2 membros.', '{"maxAlbums":1,"maxStickers":325,"maxMembers":2,"darkMode":false}'::jsonb, true),
	('premium_monthly', 'Premium Mensal', 490, 'month', 'Álbuns ilimitados, álbum completo e recursos premium.', '{"maxAlbums":-1,"maxStickers":980,"maxMembers":-1,"darkMode":true}'::jsonb, true),
	('premium_lifetime', 'Premium Lifetime', 3000, 'one_time', 'Premium vitalício com álbuns ilimitados e álbum completo.', '{"maxAlbums":-1,"maxStickers":980,"maxMembers":-1,"darkMode":true}'::jsonb, true)
ON CONFLICT ("slug") DO UPDATE SET
	"name" = EXCLUDED."name",
	"price_cents" = EXCLUDED."price_cents",
	"interval" = EXCLUDED."interval",
	"description" = EXCLUDED."description",
	"features" = EXCLUDED."features",
	"is_active" = EXCLUDED."is_active",
	"updated_at" = now();
