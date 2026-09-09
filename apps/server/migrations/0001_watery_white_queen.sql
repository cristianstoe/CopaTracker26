CREATE TABLE "payments" (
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
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "plans" (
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
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plans_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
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
--> statement-breakpoint
ALTER TABLE "albums" ADD COLUMN "is_limited" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "plan_status" text DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "plan_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "subscription_id" integer;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "payments_user_id_idx" ON "payments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "payments_mp_payment_id_idx" ON "payments" USING btree ("mp_payment_id");--> statement-breakpoint
CREATE INDEX "payments_mp_order_id_idx" ON "payments" USING btree ("mp_order_id");--> statement-breakpoint
CREATE INDEX "payments_mp_preapproval_id_idx" ON "payments" USING btree ("mp_preapproval_id");--> statement-breakpoint
CREATE INDEX "payments_external_ref_idx" ON "payments" USING btree ("mp_external_reference");--> statement-breakpoint
CREATE INDEX "payments_status_idx" ON "payments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "subscriptions_user_id_idx" ON "subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "subscriptions_status_idx" ON "subscriptions" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_active_user_idx" ON "subscriptions" USING btree ("user_id") WHERE "subscriptions"."status" = 'active';--> statement-breakpoint
CREATE INDEX "subscriptions_mp_preapproval_id_idx" ON "subscriptions" USING btree ("mp_preapproval_id");--> statement-breakpoint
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
