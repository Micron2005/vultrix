-- Trials can now start without a card. Existing accounts all entered one at
-- checkout, so they default to true.
ALTER TABLE "Organization" ADD COLUMN "hasPaymentMethod" BOOLEAN NOT NULL DEFAULT true;
