// Sends lead follow-up mail (rules and copy live in ./leadNurture). Called from
// POST /api/leads (instant reply) and the daily reminders cron (nurture).

import { db } from "@/lib/db";
import { emailBrandHeader, sendEmailResult } from "@/lib/email";
import { PERSONAL_BASIC_PRICE_USD, TRIAL_DAYS } from "@/lib/billing";
import { SUPPORT_EMAIL } from "@/lib/branding";
import { siteUrl } from "@/lib/seoPages";
import {
  AUTO_REPLY_COOLDOWN_MS,
  autoReplyEmail,
  leadConfirmToken,
  leadFollowupEnabled,
  leadUnsubscribeToken,
  leadUnsubscribeUrls,
  listUnsubscribeHeaders,
  marketingPostalAddress,
  NURTURE_STEP_COUNT,
  nurtureDecision,
  nurtureEmail,
} from "@/lib/leadNurture";

function ctx(name: string) {
  return {
    name,
    base: siteUrl(),
    trialDays: TRIAL_DAYS,
    fromPrice: PERSONAL_BASIC_PRICE_USD,
    supportEmail: SUPPORT_EMAIL,
  };
}

const normalize = (email: string) => email.trim().toLowerCase();

/** True if this address unsubscribed from any of its lead submissions. */
async function emailUnsubscribed(email: string): Promise<boolean> {
  const row = await db.marketingLead.findFirst({
    where: { email: { equals: normalize(email), mode: "insensitive" }, unsubscribedAt: { not: null } },
    select: { id: true },
  });
  return row !== null;
}

/** Unsubscribe every submission from this lead's address. */
export async function unsubscribeLeadEmail(leadId: string): Promise<boolean> {
  const lead = await db.marketingLead.findUnique({ where: { id: leadId }, select: { email: true } });
  if (!lead) return false;
  await db.marketingLead.updateMany({
    where: { email: { equals: normalize(lead.email), mode: "insensitive" }, unsubscribedAt: null },
    data: { unsubscribedAt: new Date() },
  });
  return true;
}

/** Double opt-in confirmation from the link in the instant reply. */
export async function confirmLeadOptIn(leadId: string): Promise<"confirmed" | "unsubscribed" | "missing"> {
  const lead = await db.marketingLead.findUnique({ where: { id: leadId } });
  if (!lead || !lead.optInRequestedAt) return "missing";
  if (await emailUnsubscribed(lead.email)) return "unsubscribed";
  if (!lead.marketingOptIn) {
    await db.marketingLead.update({
      where: { id: lead.id },
      data: { marketingOptIn: true, optInAt: new Date() },
    });
  }
  return "confirmed";
}

/** Instant "we got your message" reply. No-op unless follow-up is enabled. */
export async function sendLeadAutoReply(leadId: string): Promise<void> {
  if (!leadFollowupEnabled()) return;
  const lead = await db.marketingLead.findUnique({ where: { id: leadId } });
  if (!lead || lead.autoRepliedAt) return;

  // One reply per address per day, so the form can't be used to flood an inbox.
  const recent = await db.marketingLead.findFirst({
    where: {
      email: { equals: normalize(lead.email), mode: "insensitive" },
      autoRepliedAt: { gte: new Date(Date.now() - AUTO_REPLY_COOLDOWN_MS) },
    },
    select: { id: true },
  });
  if (recent) return;

  let confirmUrl: string | null = null;
  if (lead.optInRequestedAt && !(await emailUnsubscribed(lead.email))) {
    const token = leadConfirmToken(lead.id);
    if (token) {
      confirmUrl = `${siteUrl()}/confirm-email?l=${encodeURIComponent(lead.id)}&t=${encodeURIComponent(token)}`;
    }
  }

  const content = autoReplyEmail(ctx(lead.name), emailBrandHeader(), confirmUrl);
  const result = await sendEmailResult({
    kind: "lead_autoreply",
    orgId: null,
    to: lead.email,
    replyTo: SUPPORT_EMAIL,
    subject: content.subject,
    html: content.html,
  });
  if (result.ok) {
    await db.marketingLead.update({
      where: { id: lead.id },
      data: { autoRepliedAt: new Date() },
    });
  }
}

export type NurtureRunResult = {
  enabled: boolean;
  blockedReason: string | null;
  sent: number;
  failed: number;
};

/** Send every nurture email that is due. Safe to run more than once a day. */
export async function runLeadNurture(now = new Date()): Promise<NurtureRunResult> {
  if (!leadFollowupEnabled()) {
    return { enabled: false, blockedReason: null, sent: 0, failed: 0 };
  }
  // CAN-SPAM: commercial mail must carry a valid postal address.
  const postal = marketingPostalAddress();
  if (!postal) {
    return { enabled: true, blockedReason: "MARKETING_POSTAL_ADDRESS is not set", sent: 0, failed: 0 };
  }

  // Only rows still mid-series, so finished leads can't crowd out new ones.
  const leads = await db.marketingLead.findMany({
    where: {
      marketingOptIn: true,
      unsubscribedAt: null,
      status: { notIn: ["won", "lost"] },
      nurtureStep: { lt: NURTURE_STEP_COUNT },
    },
    orderBy: { createdAt: "asc" },
    take: 500,
  });
  if (leads.length === 0) return { enabled: true, blockedReason: null, sent: 0, failed: 0 };

  const emails = [...new Set(leads.map((lead) => normalize(lead.email)))];
  // Leads who already signed up get no more nurture mail.
  const owners = await db.user.findMany({
    where: { email: { in: emails, mode: "insensitive" } },
    select: { email: true },
  });
  const signedUp = new Set(owners.map((u) => normalize(u.email ?? "")));

  const base = siteUrl();
  const sentTo = new Set<string>();
  let sent = 0;
  let failed = 0;
  for (const lead of leads) {
    const email = normalize(lead.email);
    if (sentTo.has(email)) continue; // one email per address per run
    const decision = nurtureDecision(lead, now, signedUp);
    if (!decision.send) continue;
    // Re-check right before sending: they may have unsubscribed (from any of
    // their submissions) since the batch was loaded.
    if (await emailUnsubscribed(email)) continue;

    const token = leadUnsubscribeToken(lead.id);
    if (!token) {
      return { enabled: true, blockedReason: "INTAKE_SIGNING_SECRET is not set", sent, failed };
    }
    const urls = leadUnsubscribeUrls(base, lead.id, token);
    const content = nurtureEmail(decision.step, ctx(lead.name), emailBrandHeader(), urls.page, postal);
    if (!content) continue;

    sentTo.add(email);
    const result = await sendEmailResult({
      kind: `lead_nurture_${decision.step + 1}`,
      orgId: null,
      to: lead.email,
      replyTo: SUPPORT_EMAIL,
      subject: content.subject,
      html: content.html,
      headers: listUnsubscribeHeaders(urls, SUPPORT_EMAIL),
    });
    if (result.ok) {
      sent++;
      await db.marketingLead.update({
        where: { id: lead.id },
        data: { nurtureStep: decision.step + 1, lastNurtureAt: now },
      });
    } else {
      failed++;
    }
  }
  return { enabled: true, blockedReason: null, sent, failed };
}
