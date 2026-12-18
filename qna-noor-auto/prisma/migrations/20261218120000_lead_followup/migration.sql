ALTER TABLE "MarketingLead"
ADD COLUMN "optInRequestedAt" TIMESTAMP(3),
ADD COLUMN "marketingOptIn" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "optInAt" TIMESTAMP(3),
ADD COLUMN "unsubscribedAt" TIMESTAMP(3),
ADD COLUMN "autoRepliedAt" TIMESTAMP(3),
ADD COLUMN "nurtureStep" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastNurtureAt" TIMESTAMP(3);

CREATE INDEX "MarketingLead_marketingOptIn_unsubscribedAt_idx" ON "MarketingLead"("marketingOptIn", "unsubscribedAt");

CREATE INDEX "MarketingLead_email_idx" ON "MarketingLead"("email");
