import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { GRACE_DAYS, priceForAccount } from "@/lib/billing";
import { MUSIC_ADDON_PRICE_USD } from "@/lib/musicAddon";
import { sendEmail } from "@/lib/email";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/branding";
import { siteUrl } from "@/lib/seoPages";
import {
  TRIAL_REMINDER_DAYS,
  shouldSendTrialReminder,
  trialReminderEmail,
} from "@/lib/trialReminder";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { getStripe } from "@/lib/stripe";
import { subscriptionHasPaymentMethod } from "@/lib/trialCard";

/**
 * Daily billing enforcement. Puts on hold any business whose payment has been
 * failing for longer than the grace period (GRACE_DAYS). Businesses are given
 * the grace window so Stripe's automatic card retries can recover first; a
 * successful payment clears pastDueSince (see the webhook), sparing them.
 *
 * Protected by CRON_SECRET: Vercel Cron sends it as a Bearer token. Manual
 * businesses (no subscription, pastDueSince null) are never touched.
 *
 * It also emails the "your free trial ends soon" reminder TRIAL_REMINDER_DAYS
 * before a trial ends (auto-renewal laws), once per business.
 */
export async function GET(req: Request) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - GRACE_DAYS * 24 * 60 * 60 * 1000);

  const overdue = await db.organization.findMany({
    where: {
      status: "ACTIVE",
      billingExempt: false,
      pastDueSince: { not: null, lt: cutoff },
    },
    select: { id: true, name: true },
  });

  if (overdue.length > 0) {
    await db.organization.updateMany({
      where: { id: { in: overdue.map((o) => o.id) } },
      data: { status: "SUSPENDED" },
    });
  }

  const reminded = await sendTrialReminders();

  return NextResponse.json({
    suspended: overdue.length,
    trialReminders: reminded,
    businesses: overdue.map((o) => o.name),
  });
}

async function sendTrialReminders(): Promise<number> {
  const now = new Date();
  const horizon = new Date(now.getTime() + TRIAL_REMINDER_DAYS * 24 * 60 * 60 * 1000);
  const orgs = await db.organization.findMany({
    where: {
      billingExempt: false,
      subscriptionStatus: "trialing",
      trialReminderSentAt: null,
      trialEndsAt: { gt: now, lte: horizon },
      // Only real Stripe trials auto-renew; admin-granted local trials don't.
      stripeSubscriptionId: { not: null },
    },
    select: {
      id: true,
      name: true,
      billingExempt: true,
      subscriptionStatus: true,
      trialEndsAt: true,
      trialReminderSentAt: true,
      hasPaymentMethod: true,
      stripeSubscriptionId: true,
      timezone: true,
      billingEmail: true,
      accountType: true,
      features: true,
      musicAddon: true,
      users: {
        where: { role: "OWNER", email: { not: null } },
        select: { email: true },
        take: 1,
      },
    },
  });

  let sent = 0;
  for (const org of orgs) {
    if (!shouldSendTrialReminder(org, now) || !org.trialEndsAt) continue;
    const to = org.billingEmail ?? org.users[0]?.email;
    if (!to) continue;
    const monthlyPrice =
      priceForAccount(org.accountType, org.features.includes("invoices")) +
      (org.musicAddon ? MUSIC_ADDON_PRICE_USD : 0);
    const { subject, html } = trialReminderEmail({
      brand: APP_NAME,
      businessName: org.name,
      trialEndsAt: org.trialEndsAt,
      monthlyPrice,
      hasPaymentMethod: await chargeableCard(org),
      timeZone: org.timezone,
      billingUrl: `${siteUrl()}/billing`,
      supportEmail: SUPPORT_EMAIL,
    });
    const ok = await sendEmail({
      to,
      subject,
      html,
      replyTo: SUPPORT_EMAIL,
      kind: "trial_reminder",
      orgId: org.id,
    });
    if (ok) {
      await db.organization.update({
        where: { id: org.id },
        data: { trialReminderSentAt: now },
      });
      sent++;
    }
  }
  return sent;
}

/**
 * Whether Stripe can charge a card when the trial ends: the subscription's own
 * default, or the customer's (a card saved in the billing portal lives there).
 * Returns null when Stripe can't be reached, so the email makes no promise.
 */
async function chargeableCard(org: {
  hasPaymentMethod: boolean;
  stripeSubscriptionId: string | null;
}): Promise<boolean | null> {
  if (org.hasPaymentMethod) return true;
  if (!org.stripeSubscriptionId) return null;
  try {
    const sub = await getStripe().subscriptions.retrieve(org.stripeSubscriptionId, {
      expand: ["customer"],
    });
    if (subscriptionHasPaymentMethod(sub)) return true;
    const customer = sub.customer;
    if (typeof customer === "string" || customer.deleted) return null;
    return Boolean(customer.invoice_settings?.default_payment_method || customer.default_source);
  } catch {
    return null;
  }
}
