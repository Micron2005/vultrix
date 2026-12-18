// Google Analytics 4 and Search Console verification for the public site.
// Both are off until their env vars are set, so nothing loads by default.
//   NEXT_PUBLIC_GA_MEASUREMENT_ID  e.g. G-ABC123XYZ
//   GOOGLE_SITE_VERIFICATION       the content value of Search Console's HTML tag

const GA_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;

/** The GA4 measurement id, or null when unset or malformed. */
export function gaMeasurementId(raw = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID): string | null {
  const id = raw?.trim().toUpperCase();
  return id && GA_ID_PATTERN.test(id) ? id : null;
}

/** Search Console's verification token, or undefined when unset. */
export function googleSiteVerification(raw = process.env.GOOGLE_SITE_VERIFICATION): string | undefined {
  const token = raw?.trim();
  return token && /^[A-Za-z0-9_-]{10,100}$/.test(token) ? token : undefined;
}

// Marketing pages only. Customer portal links (/p/<token>, /e/, /b/ and the
// rest) carry access tokens in the URL, so analytics must never load there.
const ANALYTICS_EXACT_PATHS = new Set(["/", "/home", "/signup", "/terms", "/privacy", "/accessibility", "/status"]);

/** True when GA may load on this path. */
export function isAnalyticsPath(pathname: string): boolean {
  if (ANALYTICS_EXACT_PATHS.has(pathname)) return true;
  return /^\/for\/[a-z0-9-]+$/.test(pathname);
}

/** Cookie that records the visitor's analytics choice ("off" or "ok"). */
export const ANALYTICS_CHOICE_COOKIE = "vx-analytics";

/**
 * Whether GA may load for this visitor. A Global Privacy Control or Do Not
 * Track signal, or an "off" choice in the cookie notice, keeps it off.
 */
export function analyticsAllowed(signals: {
  globalPrivacyControl?: boolean | null;
  doNotTrack?: string | null;
  choice?: string | null;
}): boolean {
  if (signals.globalPrivacyControl === true) return false;
  if (signals.doNotTrack === "1" || signals.doNotTrack === "yes") return false;
  return signals.choice !== "off";
}
