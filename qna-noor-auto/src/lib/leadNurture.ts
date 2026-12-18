// Lead follow-up for the public marketing site: an instant "we got your
// message" reply to every lead, and a short nurture sequence for leads who
// ticked the marketing opt-in box. Pure logic only (no db, no fetch) so the
// rules that keep us inside CAN-SPAM / GDPR are unit-tested:
//
//   - Nothing sends unless LEAD_FOLLOWUP_ENABLED=1 (owner turns it on).
//   - Nurture emails go only to leads with marketingOptIn = true.
//   - Every nurture email carries a working unsubscribe link, a one-click
//     List-Unsubscribe header, and the sender's postal address
//     (MARKETING_POSTAL_ADDRESS). Without that address nurture refuses to send.
//   - A lead stops getting nurture mail once they unsubscribe, sign up, or are
//     marked won/lost in /admin/leads.

import crypto from "node:crypto";

type Env = Record<string, string | undefined>;

export const LEAD_FOLLOWUP_FLAG = "LEAD_FOLLOWUP_ENABLED";

export function leadFollowupEnabled(env: Env = process.env): boolean {
  return env[LEAD_FOLLOWUP_FLAG] === "1" || env[LEAD_FOLLOWUP_FLAG] === "true";
}

export function marketingPostalAddress(env: Env = process.env): string | null {
  const value = env.MARKETING_POSTAL_ADDRESS?.trim();
  return value ? value : null;
}

/** Days after the lead was captured that each nurture email goes out. */
export const NURTURE_SCHEDULE_DAYS = [1, 4, 9] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export type NurtureLead = {
  id: string;
  email: string;
  status: string;
  marketingOptIn: boolean;
  unsubscribedAt: Date | null;
  nurtureStep: number;
  createdAt: Date;
};

/** When the next nurture email is due, or null if the sequence is over. */
export function nextNurtureAt(lead: Pick<NurtureLead, "createdAt" | "nurtureStep">): Date | null {
  const days = NURTURE_SCHEDULE_DAYS[lead.nurtureStep];
  if (days === undefined) return null;
  return new Date(lead.createdAt.getTime() + days * DAY_MS);
}

export type NurtureDecision =
  | { send: true; step: number }
  | { send: false; reason: "not_opted_in" | "unsubscribed" | "closed" | "signed_up" | "finished" | "not_due" };

export function nurtureDecision(
  lead: NurtureLead,
  now: Date,
  signedUpEmails: ReadonlySet<string>,
): NurtureDecision {
  if (!lead.marketingOptIn) return { send: false, reason: "not_opted_in" };
  if (lead.unsubscribedAt) return { send: false, reason: "unsubscribed" };
  if (lead.status === "won" || lead.status === "lost") return { send: false, reason: "closed" };
  if (signedUpEmails.has(lead.email.trim().toLowerCase())) return { send: false, reason: "signed_up" };
  const due = nextNurtureAt(lead);
  if (!due) return { send: false, reason: "finished" };
  if (due.getTime() > now.getTime()) return { send: false, reason: "not_due" };
  return { send: true, step: lead.nurtureStep };
}

// --- Unsubscribe tokens -----------------------------------------------------

function signingSecret(env: Env = process.env): string | null {
  return env.INTAKE_SIGNING_SECRET || env.STOCK_SCAN_SIGNING_SECRET || null;
}

function leadToken(purpose: string, leadId: string, env: Env): string | null {
  const secret = signingSecret(env);
  if (!secret) return null;
  return crypto.createHmac("sha256", secret).update(`${purpose}:${leadId}`).digest("base64url");
}

function verifyLeadToken(purpose: string, leadId: string, token: string, env: Env): boolean {
  const expected = leadToken(purpose, leadId, env);
  if (!expected || !token || expected.length !== token.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

export function leadUnsubscribeToken(leadId: string, env: Env = process.env): string | null {
  return leadToken("lead", leadId, env);
}

export function verifyLeadUnsubscribeToken(leadId: string, token: string, env: Env = process.env): boolean {
  return verifyLeadToken("lead", leadId, token, env);
}

/** Double opt-in: the box on the form only *requests* marketing mail; the
 *  lead must click the confirm link we email them before nurture starts. */
export function leadConfirmToken(leadId: string, env: Env = process.env): string | null {
  return leadToken("optin", leadId, env);
}

export function verifyLeadConfirmToken(leadId: string, token: string, env: Env = process.env): boolean {
  return verifyLeadToken("optin", leadId, token, env);
}

/** Auto-replies to the same address are limited to one per this window. */
export const AUTO_REPLY_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function leadUnsubscribeUrls(base: string, leadId: string, token: string) {
  const qs = `l=${encodeURIComponent(leadId)}&t=${encodeURIComponent(token)}`;
  return { page: `${base}/unsubscribe?${qs}`, oneClick: `${base}/api/unsubscribe?${qs}` };
}

// --- Email content ----------------------------------------------------------

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "there";
}

export type EmailContent = { subject: string; html: string };

type Ctx = {
  name: string;
  base: string;
  trialDays: number;
  /** Lowest monthly price, for "plans from $X" copy. */
  fromPrice: number;
  supportEmail: string;
};

const wrap = (header: string, body: string, footer: string) =>
  `<div style="max-width:560px;margin:0 auto;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#18181b;font-size:15px;line-height:1.55">${header}${body}${footer}</div>`;

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px">${esc(label)}</a></p>`;

const utm = (base: string, path: string, campaign: string) =>
  `${base}${path}${path.includes("?") ? "&" : "?"}utm_source=email&utm_medium=lead_followup&utm_campaign=${campaign}`;

/** Instant reply to a lead's contact-form or chat message. Not marketing. */
export function autoReplyEmail(ctx: Ctx, header: string, confirmUrl: string | null = null): EmailContent {
  const body = `
    <h2 style="margin:0 0 8px">Thanks, ${esc(firstName(ctx.name))}, we got your message</h2>
    <p>A real person will reply soon, usually the same day. If it's easier, just reply to this email.</p>
    <p>While you wait, you can click around a live demo shop with sample data, or start a ${ctx.trialDays}-day free trial. Plans start at $${ctx.fromPrice}/month and there's no contract.</p>
    ${button(utm(ctx.base, "/demo", "autoreply"), "Open the live demo")}
    <p style="margin:0"><a href="${esc(utm(ctx.base, "/signup", "autoreply"))}" style="color:#18181b">Or start your free trial</a></p>${
      confirmUrl
        ? `<p style="margin-top:20px">You also asked for a few emails with tips and offers. <a href="${esc(confirmUrl)}" style="color:#18181b">Confirm that here</a>; if you didn't ask, ignore this and you won't get them.</p>`
        : ""
    }`;
  const footer = `<p style="margin-top:28px;color:#71717a;font-size:12px">You're getting this because you contacted Vultrix at ${esc(ctx.base.replace(/^https?:\/\//, ""))}. Questions: ${esc(ctx.supportEmail)}</p>`;
  return { subject: "We got your message — Vultrix", html: wrap(header, body, footer) };
}

const NURTURE_STEPS: ReadonlyArray<(ctx: Ctx) => { subject: string; body: string }> = [
  (ctx) => ({
    subject: "See Vultrix run a real shop day",
    body: `
      <h2 style="margin:0 0 8px">Hi ${esc(firstName(ctx.name))},</h2>
      <p>The quickest way to see if Vultrix fits is to try a day in the demo shop: write an estimate, approve it, turn it into a repair order, and send the invoice with a pay link.</p>
      <p>It resets on its own, so you can't break anything.</p>
      ${button(utm(ctx.base, "/demo", "nurture_1"), "Try the demo shop")}`,
  }),
  (ctx) => ({
    subject: "Built by a working repair shop",
    body: `
      <h2 style="margin:0 0 8px">Why Vultrix exists</h2>
      <p>Vultrix started inside an independent auto repair shop that was tired of paper repair orders and expensive software full of features nobody used.</p>
      <p>So it does the everyday work well: estimates customers approve from their phone, VIN lookup, parts, inspections, invoices and online payment, for one flat price with no per-tech fees.</p>
      <p>Moving from another tool? Reply to this email and we'll help you import your customers and vehicles.</p>
      ${button(utm(ctx.base, "/signup", "nurture_2"), `Start your ${ctx.trialDays}-day free trial`)}`,
  }),
  (ctx) => ({
    subject: "Any questions before you try it?",
    body: `
      <h2 style="margin:0 0 8px">Last note from us</h2>
      <p>This is the last email in this series. If Vultrix isn't right for you, no hard feelings.</p>
      <p>If it might be: the ${ctx.trialDays}-day trial is free, plans start at $${ctx.fromPrice}/month, it's month-to-month, and you can cancel from your billing page any time. Reply with any question and a person will answer.</p>
      ${button(utm(ctx.base, "/signup", "nurture_3"), "Start free trial")}`,
  }),
];

export const NURTURE_STEP_COUNT = NURTURE_STEPS.length;

export function nurtureEmail(
  step: number,
  ctx: Ctx,
  header: string,
  unsubscribeUrl: string,
  postalAddress: string,
): EmailContent | null {
  const build = NURTURE_STEPS[step];
  if (!build) return null;
  const { subject, body } = build(ctx);
  const footer = `<p style="margin-top:28px;color:#71717a;font-size:12px;line-height:1.5">You're getting this because you asked for Vultrix updates when you contacted us. <a href="${esc(unsubscribeUrl)}" style="color:#71717a">Unsubscribe</a><br>${esc(postalAddress)}</p>`;
  return { subject, html: wrap(header, body, footer) };
}

export function listUnsubscribeHeaders(urls: { page: string; oneClick: string }, mailto: string) {
  return {
    "List-Unsubscribe": `<${urls.oneClick}>, <mailto:${mailto}?subject=unsubscribe>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}
