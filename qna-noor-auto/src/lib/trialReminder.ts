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

function safeZone(zone: string | undefined): string {
  if (!zone) return "America/New_York";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return zone;
  } catch {
    return "America/New_York";
  }
}

export function trialReminderEmail(args: {
  brand: string;
  businessName: string;
  trialEndsAt: Date;
  monthlyPrice: number;
  /** true: Stripe can charge a saved card. false: confirmed none. null: unknown. */
  hasPaymentMethod: boolean | null;
  billingUrl: string;
  supportEmail: string;
  /** The business's IANA time zone; falls back to Eastern if invalid. */
  timeZone?: string;
}): { subject: string; html: string } {
  const zone = safeZone(args.timeZone);
  const date = args.trialEndsAt.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: zone,
  });
  // Exact end moment, e.g. "December 23, 2026 at 9:00 AM PST".
  const when = args.trialEndsAt.toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: zone,
    timeZoneName: "short",
  });
  const price = `$${args.monthlyPrice}/month`;
  const brand = esc(args.brand);
  const url = esc(args.billingUrl);
  const support = esc(args.supportEmail);
  const subject = `Your ${args.brand} free trial ends on ${date}`;
  const cancel = `sign in, go to <a href="${url}">Billing</a>, choose <em>Manage billing</em>, then <em>Cancel subscription</em>. No call needed.`;
  const what = args.hasPaymentMethod === null
    ? `<p>If a card is saved on your account, your subscription starts automatically at that time and the card will be charged <strong>${price}</strong> (plus any add-ons and tax), then every month until you cancel. If no card is saved, you will not be charged and your account will be paused.</p>
<p><strong>Don't want to continue?</strong> Cancel before ${esc(when)}: ${cancel}</p>`
    : args.hasPaymentMethod
    ? `<p>On that date your subscription starts automatically and the card on file will be charged <strong>${price}</strong> (plus any add-ons and tax). It then renews every month at that price until you cancel.</p>
<p><strong>Don't want to continue?</strong> Cancel before ${esc(when)} and you won't be charged: ${cancel}</p>`
    : `<p>You haven't added a card, so <strong>you will not be charged</strong>. When the trial ends your account will be paused. To keep using ${brand} for ${price}, add a card on your <a href="${url}">Billing</a> page. It then renews monthly until you cancel, and you can cancel online anytime.</p>`;
  const html = `<p>Hi ${esc(args.businessName)},</p>
<p>Your free trial of ${brand} ends on <strong>${esc(when)}</strong>.</p>
${what}
<p>Questions? Just reply or email <a href="mailto:${support}">${support}</a>.</p>
<p>The ${brand} team</p>`;
  return { subject, html };
}
