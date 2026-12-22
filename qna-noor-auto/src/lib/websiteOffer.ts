import { z } from "zod";

// "We build your shop a website" offer, sold from /websites.
//
// PAID: $350 one-time, paid by card through Stripe Checkout on the platform
// account. Includes 12 months of Vultrix at no charge (applied by an admin as a
// 365-day trial once the shop's account exists) and the first year of the
// domain. PROMO: the website is free in exchange for promoting Vultrix, limited
// to the first WEBSITE_FREE_SLOTS shops. Framework-free so it stays testable.

export const WEBSITE_PRICE_CENTS = 35_000;
export const WEBSITE_FREE_SLOTS = 5;
export const WEBSITE_FREE_VULTRIX_MONTHS = 12;
/** Bump when /websites/terms changes in a way a buyer should re-accept. */
export const WEBSITE_TERMS_VERSION = "2026-12-22";

export const WEBSITE_PLANS = ["PAID", "PROMO"] as const;
export type WebsitePlan = (typeof WEBSITE_PLANS)[number];

export const WEBSITE_STATUSES = [
  "NEW",
  "AWAITING_PAYMENT",
  "PAID",
  "BUILDING",
  "LIVE",
  "CANCELED",
  "REFUNDED",
  "DECLINED",
] as const;
export type WebsiteStatus = (typeof WEBSITE_STATUSES)[number];

/**
 * Statuses that hold one of the limited free slots. A new free request (NEW)
 * doesn't hold one: a spot is taken only when an admin approves it (BUILDING),
 * so anonymous form posts can't use up the free spots.
 */
export const SLOT_HOLDING_STATUSES: string[] = ["BUILDING", "LIVE"];

export function promoSlotHolding(status: string): boolean {
  return SLOT_HOLDING_STATUSES.includes(status);
}

export function freeSlotsLeft(slotsTaken: number): number {
  return Math.max(0, WEBSITE_FREE_SLOTS - slotsTaken);
}

const text = (max: number) => z.string().trim().max(max).default("");

export const WebsiteOrderInput = z.object({
  plan: z.enum(WEBSITE_PLANS),
  shopName: z.string().trim().min(1, "Shop name is required").max(120),
  contactName: z.string().trim().min(1, "Your name is required").max(120),
  email: z.string().trim().toLowerCase().email("A valid email is required").max(200),
  phone: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v.replace(/\D/g, "").length >= 10, "A valid phone number is required"),
  address: text(200),
  city: text(80),
  state: text(40),
  services: text(2000),
  hours: text(500),
  hasDomain: z.boolean().default(false),
  domain: text(120),
  photosLink: text(500),
  notes: text(2000),
  acceptTerms: z.literal(true, { message: "Please accept the terms" }),
  // PROMO only: the shop agrees to the promotion terms (disclosure etc.).
  acceptPromo: z.boolean().default(false),
});
export type WebsiteOrderInput = z.infer<typeof WebsiteOrderInput>;

export type ParsedOrder =
  | { ok: true; data: WebsiteOrderInput }
  | { ok: false; error: string };

export function parseWebsiteOrder(raw: unknown): ParsedOrder {
  const parsed = WebsiteOrderInput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid order" };
  }
  if (parsed.data.plan === "PROMO" && !parsed.data.acceptPromo) {
    return { ok: false, error: "Please accept the promotion terms" };
  }
  if (parsed.data.photosLink && !/^https:\/\//i.test(parsed.data.photosLink)) {
    return { ok: false, error: "The photos link should start with https://" };
  }
  return { ok: true, data: parsed.data };
}

export function formatUsd(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  })}`;
}
