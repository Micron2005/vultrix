/**
 * Product branding for the hosted platform. These are the platform-wide names
 * (the SaaS itself), not a tenant's shop name — each business sets its own shop
 * name, which is what they see once logged in. Override via env at deploy time.
 */
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Vultrix";

export const APP_OWNER =
  process.env.NEXT_PUBLIC_APP_OWNER?.trim() || "M.S.A.M Enterprise";

/** e.g. "Vultrix is owned by M.S.A.M Enterprise" */
export const APP_OWNER_LINE = `${APP_NAME} is owned by ${APP_OWNER}`;

/** Contact address shown on the legal pages and used for legal notices. */
export const LEGAL_CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL?.trim() || "support@vultrix.net";

/** Public support/sales contact shown on the marketing site and flyer. */
export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support@vultrix.net";

/** Address used for automated mail. */
export const NOREPLY_EMAIL =
  process.env.NEXT_PUBLIC_NOREPLY_EMAIL?.trim() || "noreply@vultrix.net";

/** Address used for subscription and billing questions. */
export const SALES_EMAIL =
  process.env.NEXT_PUBLIC_SALES_EMAIL?.trim() || "sales@vultrix.net";

/** Default sender for automated mail. */
export const DEFAULT_MAIL_FROM = `${APP_NAME} <${NOREPLY_EMAIL}>`;

/** Jurisdiction whose law governs the Terms (override per deploy). */
export const LEGAL_GOVERNING_LAW =
  process.env.NEXT_PUBLIC_LEGAL_GOVERNING_LAW?.trim() ||
  "the Commonwealth of Virginia, United States";

/** Last-updated date shown on the legal pages. */
export const LEGAL_LAST_UPDATED =
  process.env.NEXT_PUBLIC_LEGAL_LAST_UPDATED?.trim() || "December 22, 2026";

/**
 * Mailing address for legal notices and the CAN-SPAM footer. Set
 * NEXT_PUBLIC_LEGAL_POSTAL_ADDRESS (or MARKETING_POSTAL_ADDRESS) in production;
 * when unset, the legal pages point people to the contact email instead.
 */
export const LEGAL_POSTAL_ADDRESS =
  process.env.NEXT_PUBLIC_LEGAL_POSTAL_ADDRESS?.trim() ||
  process.env.MARKETING_POSTAL_ADDRESS?.trim() ||
  "";

/** County used for court venue in the Terms (Virginia). */
export const LEGAL_VENUE =
  process.env.NEXT_PUBLIC_LEGAL_VENUE?.trim() ||
  "the state courts of Virginia, or the U.S. District Court for the district in Virginia where we are based";
