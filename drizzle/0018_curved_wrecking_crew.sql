CREATE TABLE "monthly_account_snapshot" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"account_id" text NOT NULL,
	"snapshot_date" date NOT NULL,
	"account_name" text NOT NULL,
	"account_kind" text NOT NULL,
	"currency" text NOT NULL,
	"is_archived" boolean NOT NULL,
	"balance" numeric(18, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "monthly_account_snapshot_name_not_blank" CHECK (btrim("monthly_account_snapshot"."account_name") <> ''),
	CONSTRAINT "monthly_account_snapshot_kind_allowed" CHECK ("monthly_account_snapshot"."account_kind" in ('bank', 'cash')),
	CONSTRAINT "monthly_account_snapshot_currency_allowed" CHECK ("monthly_account_snapshot"."currency" in ('UYU', 'USD'))
);
--> statement-breakpoint
ALTER TABLE "monthly_account_snapshot" ADD CONSTRAINT "monthly_account_snapshot_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monthly_account_snapshot" ADD CONSTRAINT "monthly_account_snapshot_account_id_financial_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."financial_account"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "monthly_account_snapshot_user_account_date_unique" ON "monthly_account_snapshot" USING btree ("user_id","account_id","snapshot_date");--> statement-breakpoint
CREATE INDEX "monthly_account_snapshot_date_idx" ON "monthly_account_snapshot" USING btree ("snapshot_date");
