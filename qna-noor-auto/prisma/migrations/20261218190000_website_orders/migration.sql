-- CreateTable
CREATE TABLE "WebsiteOrder" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "plan" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "shopName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "services" TEXT NOT NULL DEFAULT '',
    "hours" TEXT NOT NULL DEFAULT '',
    "hasDomain" BOOLEAN NOT NULL DEFAULT false,
    "domain" TEXT NOT NULL DEFAULT '',
    "photosLink" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "termsVersion" TEXT NOT NULL,
    "termsAcceptedAt" TIMESTAMP(3) NOT NULL,
    "amountCents" INTEGER NOT NULL DEFAULT 0,
    "stripeSessionId" TEXT,
    "paidAt" TIMESTAMP(3),
    "adminNotes" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "WebsiteOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WebsiteOrder_stripeSessionId_key" ON "WebsiteOrder"("stripeSessionId");

-- CreateIndex
CREATE INDEX "WebsiteOrder_createdAt_idx" ON "WebsiteOrder"("createdAt");

-- CreateIndex
CREATE INDEX "WebsiteOrder_plan_status_idx" ON "WebsiteOrder"("plan", "status");
