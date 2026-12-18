-- Referral links and "How did you hear about us?" captured at signup.
-- All columns are nullable, so this is safe on live data.
ALTER TABLE "Organization"
ADD COLUMN     "referralCode" TEXT,
ADD COLUMN     "referredByOrgId" TEXT,
ADD COLUMN     "referralCodeUsed" TEXT,
ADD COLUMN     "referralRewardedAt" TIMESTAMP(3),
ADD COLUMN     "heardAbout" TEXT,
ADD COLUMN     "heardAboutDetail" TEXT,
ADD COLUMN     "signupUtm" TEXT;

CREATE UNIQUE INDEX "Organization_referralCode_key" ON "Organization"("referralCode");

CREATE INDEX "Organization_referredByOrgId_idx" ON "Organization"("referredByOrgId");
