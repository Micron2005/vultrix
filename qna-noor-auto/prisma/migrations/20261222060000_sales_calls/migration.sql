-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "salesCallsEnabled" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "SalesProspect" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "listNumber" INTEGER,
    "priority" TEXT NOT NULL DEFAULT '',
    "shopName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "phoneKey" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "website" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "doNotCall" BOOLEAN NOT NULL DEFAULT false,
    "doNotCallAt" TIMESTAMP(3),
    "nationalDncCheckedAt" TIMESTAMP(3),
    "followUpAt" TIMESTAMP(3),
    "spokeWith" TEXT NOT NULL DEFAULT '',
    "interestedIn" TEXT NOT NULL DEFAULT '',
    "budget" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "callCount" INTEGER NOT NULL DEFAULT 0,
    "lastCalledAt" TIMESTAMP(3),
    "lastCallerName" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesProspect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesCall" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "prospectId" TEXT NOT NULL,
    "userId" TEXT,
    "callerName" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SalesCall_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SalesProspect_orgId_status_idx" ON "SalesProspect"("orgId", "status");

-- CreateIndex
CREATE INDEX "SalesProspect_orgId_followUpAt_idx" ON "SalesProspect"("orgId", "followUpAt");

-- CreateIndex
CREATE UNIQUE INDEX "SalesProspect_orgId_phoneKey_key" ON "SalesProspect"("orgId", "phoneKey");

-- CreateIndex
CREATE INDEX "SalesCall_orgId_createdAt_idx" ON "SalesCall"("orgId", "createdAt");

-- CreateIndex
CREATE INDEX "SalesCall_prospectId_createdAt_idx" ON "SalesCall"("prospectId", "createdAt");

-- AddForeignKey
ALTER TABLE "SalesProspect" ADD CONSTRAINT "SalesProspect_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesCall" ADD CONSTRAINT "SalesCall_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesCall" ADD CONSTRAINT "SalesCall_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "SalesProspect"("id") ON DELETE CASCADE ON UPDATE CASCADE;

