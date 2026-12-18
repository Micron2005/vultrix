import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  createBehindPaceNotifications,
  createGoalsTodayNotifications,
  sendDailyDigestForOrg,
} from "@/lib/dailyDigest";
import { createLowStockNotifications } from "@/lib/lowStock";
import { sendDueRemindersForOrg } from "@/lib/reminders";
import { sendWeeklyReviewForOrg } from "@/lib/weeklyReview";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { runLeadNurture } from "@/lib/leadFollowup";

export async function GET(req: Request) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const organizations = await db.organization.findMany({
    where: { status: "ACTIVE" },
    select: { id: true },
  });
  const results = await Promise.all(
    organizations.map(async (organization) => {
      const [reminders, weeklyReview, dailyDigest, goalsToday, goalsBehind, lowStock] =
        await Promise.all([
        sendDueRemindersForOrg(organization.id),
        sendWeeklyReviewForOrg(organization.id),
        sendDailyDigestForOrg(organization.id),
        createGoalsTodayNotifications(organization.id),
        createBehindPaceNotifications(organization.id),
        createLowStockNotifications(organization.id),
      ]);
      return { reminders, weeklyReview, dailyDigest, goalsToday, goalsBehind, lowStock };
    }),
  );
  // Marketing-lead nurture emails (no-op unless LEAD_FOLLOWUP_ENABLED=1).
  const leadNurture = await runLeadNurture().catch((e: unknown) => {
    console.error("[cron] lead nurture failed:", e);
    return { enabled: true, blockedReason: "error", sent: 0, failed: 0 };
  });

  return NextResponse.json({
    leadNurture,
    attempted: results.reduce(
      (total, result) =>
        total +
        result.reminders.attempted +
        result.weeklyReview.attempted +
        result.dailyDigest.attempted,
      0,
    ),
    sent: results.reduce(
      (total, result) =>
        total + result.reminders.sent + result.weeklyReview.sent + result.dailyDigest.sent,
      0,
    ),
    failed: results.reduce(
      (total, result) =>
        total +
        result.reminders.failed +
        result.weeklyReview.failed +
        result.dailyDigest.failed,
      0,
    ),
    skippedNoEmail: results.reduce(
      (total, result) => total + result.reminders.skippedNoEmail + result.weeklyReview.skippedNoEmail,
      0,
    ),
    skippedEmpty: results.reduce(
      (total, result) =>
        total + result.dailyDigest.skippedEmpty,
      0,
    ),
    organizations: organizations.length,
  });
}
