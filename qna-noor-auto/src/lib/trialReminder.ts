// "Your free trial ends soon" reminder. Auto-renewal laws (Virginia, California
// and others) and the FTC expect a heads-up before a free trial turns into a
// paid subscription. Framework-free so it stays unit-testable.

/** Days before trial end that the reminder goes out. */
export const TRIAL_REMINDER_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** True when this org should get the reminder now. */
export function shouldSendTrialReminder(
  org: {
    billingExempt: boolean;
    subscriptionStatus: string | null;
    trialEndsAt: Date | null;
    trialReminderSentAt: Date | null;
  },
  now: Date,
): boolean {
  if (org.billingExempt || org.trialReminderSentAt) return false;
  if (org.subscriptionStatus !== "trialing" || !org.trialEndsAt) return false;
  const left = org.trialEndsAt.getTime() - now.getTime();
  return left > 0 && left <= TRIAL_REMINDER_DAYS * DAY_MS;
}

export function trialReminderEmail(args: {
  brand: string;
  businessName: string;
  trialEndsAt: Date;
  monthlyPrice: number;
  hasPaymentMethod: boolean;
  billingUrl: string;
  supportEmail: string;
}): { subject: string; html: string } {
  const date = args.trialEndsAt.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  });
  const price = `$${args.monthlyPrice}/month`;
  const brand = esc(args.brand);
  const url = esc(args.billingUrl);
  const support = esc(args.supportEmail);
  const subject = `Your ${args.brand} free trial ends on ${date}`;
  const what = args.hasPaymentMethod
    ? `<p>On that date your subscription starts automatically and the card on file will be charged <strong>${price}</strong> (plus any add-ons and tax). It then renews every month at that price until you cancel.</p>
<p><strong>Don't want to continue?</strong> Cancel before ${esc(date)} and you won't be charged: sign in, go to <a href="${url}">Billing</a>, choose <em>Manage billing</em>, then <em>Cancel subscription</em>. No call needed.</p>`
    : `<p>You haven't added a card, so <strong>you will not be charged</strong>. When the trial ends your account will be paused. To keep using ${brand} for ${price}, add a card on your <a href="${url}">Billing</a> page. It then renews monthly until you cancel, and you can cancel online anytime.</p>`;
  const html = `<p>Hi ${esc(args.businessName)},</p>
<p>Your free trial of ${brand} ends on <strong>${esc(date)}</strong>.</p>
${what}
<p>Questions? Just reply or email <a href="mailto:${support}">${support}</a>.</p>
<p>The ${brand} team</p>`;
  return { subject, html };
}
