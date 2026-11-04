ALTER TABLE "expense" ADD COLUMN "amount_before_discount" numeric(18, 2);--> statement-breakpoint
ALTER TABLE "expense" ADD COLUMN "discount" numeric(18, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
UPDATE "expense" SET "amount_before_discount" = "amount";--> statement-breakpoint
ALTER TABLE "expense" ALTER COLUMN "amount_before_discount" SET NOT NULL;--> statement-breakpoint
-- Keep old writers (including email and pending-entry ingestion) working without
-- inferring a tax benefit: an omitted breakdown means final amount plus zero.
CREATE FUNCTION expense_default_discount_breakdown() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.amount_before_discount IS NULL AND NEW.discount = 0 THEN
    NEW.amount_before_discount := NEW.amount;
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER expense_default_discount_breakdown
BEFORE INSERT ON expense
FOR EACH ROW EXECUTE FUNCTION expense_default_discount_breakdown();--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_amount_before_discount_positive" CHECK ("expense"."amount_before_discount" > 0);--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_discount_nonpositive" CHECK ("expense"."discount" <= 0);--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_amounts_consistent" CHECK ("expense"."amount" = "expense"."amount_before_discount" + "expense"."discount");
