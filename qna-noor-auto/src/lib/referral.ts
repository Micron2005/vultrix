// Referral links and "How did you hear about us?" for self-serve signup.
//
// Every account gets a short referral code. A shop shares
// `${base}/signup?ref=CODE`; when a new account signs up through it, the new
// Organization records who referred it. The reward (a free month for the
// referrer once the referred shop pays) is applied by the platform owner from
// /admin/signups, so nothing here moves money.
//
// Framework-free on purpose so it stays unit-testable.

export const HEARD_ABOUT_OPTIONS = [
  { value: "referral", label: "A friend or another shop" },
  { value: "google", label: "Google search" },
  { value: "facebook", label: "Facebook" },
  { value: "reddit", label: "Reddit" },
  { value: "youtube", label: "YouTube" },
  { value: "tiktok", label: "TikTok" },
  { value: "instagram", label: "Instagram" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "directory", label: "A software review site (Capterra, G2…)" },
  { value: "call", label: "A phone call from Vultrix" },
  { value: "parts_rep", label: "A parts or tool rep" },
  { value: "other", label: "Something else" },
] as const;

export type HeardAbout = (typeof HEARD_ABOUT_OPTIONS)[number]["value"];

const HEARD_ABOUT_VALUES = new Set<string>(
  HEARD_ABOUT_OPTIONS.map((option) => option.value),
);

/** A known "How did you hear about us?" answer, or null. */
export function sanitizeHeardAbout(value: unknown): HeardAbout | null {
  const v = String(value ?? "").trim().toLowerCase();
  return HEARD_ABOUT_VALUES.has(v) ? (v as HeardAbout) : null;
}

export function heardAboutLabel(value: string | null | undefined): string {
  if (!value) return "";
  return (
    HEARD_ABOUT_OPTIONS.find((option) => option.value === value)?.label ?? value
  );
}

/** Free-text detail ("who referred you?", "which group?"), trimmed and capped. */
export function sanitizeDetail(value: unknown, max = 120): string {
  return Array.from(String(value ?? ""))
    .map((ch) => {
      const code = ch.charCodeAt(0);
      return code < 32 || code === 127 ? " " : ch;
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

// No 0/O/1/I/L so a code read out over the phone isn't misheard.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_RE = /^[A-Z0-9]{4,24}$/;

/**
 * Normalize a referral code from a URL or form: uppercase, strip anything that
 * isn't a letter or digit. Returns null when it can't be a code.
 */
export function normalizeReferralCode(value: unknown): string | null {
  const code = String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  return CODE_RE.test(code) ? code : null;
}

/**
 * A new referral code: up to 6 letters of the business name plus 4 random
 * characters, e.g. "DRIVEN7K3Q". `random` is injectable for tests.
 */
export function generateReferralCode(
  name: string,
  random: () => number = Math.random,
): string {
  const prefix =
    name
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .slice(0, 6) || "SHOP";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  }
  return `${prefix}${suffix}`;
}

export function referralLink(baseUrl: string, code: string): string {
  return `${baseUrl.replace(/\/$/, "")}/signup?ref=${encodeURIComponent(code)}`;
}

/** Ad/campaign tags captured from the signup URL. */
export type SignupUtm = {
  source: string;
  medium: string;
  campaign: string;
};

export function sanitizeUtm(input: {
  source?: unknown;
  medium?: unknown;
  campaign?: unknown;
}): SignupUtm | null {
  const clean = (v: unknown) =>
    sanitizeDetail(v, 60)
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "");
  const utm = {
    source: clean(input.source),
    medium: clean(input.medium),
    campaign: clean(input.campaign),
  };
  return utm.source || utm.medium || utm.campaign ? utm : null;
}

/** "reddit / community / founder_post" — compact for one Stripe metadata value. */
export function formatUtm(utm: SignupUtm | null): string {
  if (!utm) return "";
  return [utm.source, utm.medium, utm.campaign].filter(Boolean).join(" / ");
}

/**
 * Whether a referral has earned the referrer their free month: the referred
 * account is billed (not a free account) and its subscription is active, which
 * Stripe only reaches after the trial converts into a real payment.
 */
export function referralEarned(org: {
  subscriptionStatus: string | null;
  billingExempt: boolean;
}): boolean {
  return !org.billingExempt && org.subscriptionStatus === "active";
}
