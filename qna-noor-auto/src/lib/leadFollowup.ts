// Sends lead follow-up mail (rules and copy live in ./leadNurture). Called from
// POST /api/leads (instant reply) and the daily reminders cron (nurture).

import { db } from "@/lib/db";
import { emailBrandHeader, sendEmailResult } from "@/lib/email";
import { PERSONAL_BASIC_PRICE_USD, TRIAL_DAYS } from "@/lib/billing";
import { SUPPORT_EMAIL } from "@/lib/branding";
import { siteUrl } from "@/lib/seoPages";
import {
  autoReplyEmail,
  leadFollowupEnabled,
  leadUnsubscribeToken,
  leadUnsubscribeUrls,
  listUnsubscribeHeaders,
  marketingPostalAddress,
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

/** Instant "we got your message" reply. No-op unless follow-up is enabled. */
export async function sendLeadAutoReply(leadId: string): Promise<void> {
  if (!leadFollowupEnabled()) return;
  const lead = await db.marketingLead.findUnique({ where: { id: leadId } });
  if (!lead || lead.autoRepliedAt) return;

  const content = autoReplyEmail(ctx(lead.name), emailBrandHeader());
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

  const leads = await db.marketingLead.findMany({
    where: { marketingOptIn: true, unsubscribedAt: null, status: { notIn: ["won", "lost"] } },
    orderBy: { createdAt: "asc" },
    take: 500,
  });
  if (leads.length === 0) return { enabled: true, blockedReason: null, sent: 0, failed: 0 };

  // Leads who already signed up get no more nurture mail.
  const owners = await db.user.findMany({
    where: { email: { in: leads.map((lead) => lead.email), mode: "insensitive" } },
    select: { email: true },
  });
  const signedUp = new Set(owners.map((u) => (u.email ?? "").trim().toLowerCase()));

  const base = siteUrl();
  let sent = 0;
  let failed = 0;
  for (const lead of leads) {
    const decision = nurtureDecision(lead, now, signedUp);
    if (!decision.send) continue;
    const token = leadUnsubscribeToken(lead.id);
    if (!token) {
      return { enabled: true, blockedReason: "INTAKE_SIGNING_SECRET is not set", sent, failed };
    }
    const urls = leadUnsubscribeUrls(base, lead.id, token);
    const content = nurtureEmail(decision.step, ctx(lead.name), emailBrandHeader(), urls.page, postal);
    if (!content) continue;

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
