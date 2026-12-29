CREATE TABLE IF NOT EXISTS "recurring_expense" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "auth_user"("id") ON DELETE CASCADE,
  "category_id" text NOT NULL REFERENCES "expense_category"("id"),
  "name" text NOT NULL,
  "due_day" numeric(2,0) NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "recurring_expense_due_day_check" CHECK ("due_day" BETWEEN 1 AND 31)
);
CREATE INDEX IF NOT EXISTS "recurring_expense_user_idx" ON "recurring_expense" ("user_id");
CREATE TABLE IF NOT EXISTS "recurring_payment" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "auth_user"("id") ON DELETE CASCADE,
  "recurring_id" text NOT NULL REFERENCES "recurring_expense"("id") ON DELETE CASCADE,
  "expense_id" text NOT NULL REFERENCES "expense"("id") ON DELETE CASCADE,
  "due_month" text NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "recurring_payment_month_check" CHECK ("due_month" ~ '^[0-9]{4}-(0[1-9]|1[0-2]))
);
CREATE UNIQUE INDEX IF NOT EXISTS "recurring_payment_month_unique" ON "recurring_payment" ("recurring_id","due_month");
CREATE UNIQUE INDEX IF NOT EXISTS "recurring_payment_expense_unique" ON "recurring_payment" ("expense_id");
CREATE INDEX IF NOT EXISTS "recurring_payment_user_idx" ON "recurring_payment" ("user_id");
)
);
CREATE UNIQUE INDEX IF NOT EXISTS "recurring_payment_month_unique" ON "recurring_payment" ("recurring_id","due_month");
CREATE UNIQUE INDEX IF NOT EXISTS "recurring_payment_expense_unique" ON "recurring_payment" ("expense_id");
CREATE INDEX IF NOT EXISTS "recurring_payment_user_idx" ON "recurring_payment" ("user_id");
