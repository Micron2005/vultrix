import { cookies } from "next/headers";
import crypto from "node:crypto";

// Pure auth primitives (no database access) so this module is safe to import
// from the proxy/edge runtime. Database-backed helpers like getCurrentUser live
// in ./session.ts.

export const SESSION_COOKIE = "noor_auth";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

const DEV_SESSION_SECRET = "dev-secret-change-me";

/**
 * HMAC key for session tokens and signed cookies. In production a real secret
 * is required: falling back to a well-known string would let anyone forge a
 * session cookie for any user id, so we fail closed instead.
 */
export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.APP_PASSWORD;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET is not set. Refusing to sign or verify sessions with the development fallback.",
    );
  }
  return DEV_SESSION_SECRET;
}

function sign(value: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("hex");
}

export function makeSignedValue(value: string): string {
  return `${value}.${sign(value)}`;
}

export function verifySignedValue(value: string | undefined | null): string | null {
  if (!value) return null;
  const separator = value.lastIndexOf(".");
  if (separator <= 0) return null;
  const body = value.slice(0, separator);
  const provided = value.slice(separator + 1);
  const expected = sign(body);
  if (expected.length !== provided.length) return null;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(provided, "hex"),
    )
      ? body
      : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Session token: a signed cookie that identifies the logged-in user. The body
// embeds the userId so each request can resolve the user (and their org).
//   token = `${userId}.${ts}.${nonce}.${sig}`
// ---------------------------------------------------------------------------

export function makeToken(userId: string): string {
  const body = `${userId}.${Date.now().toString(36)}.${crypto
    .randomBytes(16)
    .toString("hex")}`;
  return makeSignedValue(body);
}

function verifiedTokenParts(
  token: string | undefined | null,
): { userId: string; nonce: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [userId, ts, nonce, sig] = parts;
  const body = `${userId}.${ts}.${nonce}`;
  const expected = sign(body);
  if (expected.length !== sig.length) return null;
  try {
    const ok = crypto.timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(sig, "hex"),
    );
    return ok ? { userId, nonce } : null;
  } catch {
    return null;
  }
}

/** Verify a token's signature and return the userId it carries, else null. */
export function userIdFromToken(token: string | undefined | null): string | null {
  return verifiedTokenParts(token)?.userId ?? null;
}

/** Verify a token's signature and return its nonce, else null. */
export function tokenNonce(token: string | undefined | null): string | null {
  return verifiedTokenParts(token)?.nonce ?? null;
}

// ---------------------------------------------------------------------------
// Password hashing (scrypt via node:crypto — no native deps).
//   stored = `scrypt$${saltHex}$${hashHex}`
// ---------------------------------------------------------------------------

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length);
  if (expected.length !== actual.length) return false;
  try {
    return crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Cookie helpers
// ---------------------------------------------------------------------------

export async function createSession(
  userId: string,
  remember = true,
): Promise<void> {
  await setSessionCookie(userId, remember ? COOKIE_MAX_AGE : undefined);
}

export async function createSessionWithMaxAge(
  userId: string,
  maxAge: number,
): Promise<void> {
  await setSessionCookie(userId, maxAge);
}

async function setSessionCookie(
  userId: string,
  maxAge: number | undefined,
): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, makeToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(maxAge === undefined ? {} : { maxAge }),
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export function isPublicPath(pathname: string): boolean {
  // The homepage is the public Vultrix marketing landing page for logged-out
  // visitors. src/app/page.tsx still renders the dashboard for signed-in users,
  // so allowing "/" through the proxy only serves the landing page publicly.
  if (pathname === "/") return true;
  if (pathname === "/home") return true;
  if (pathname === "/login") return true;
  if (pathname === "/admin/login") return true;
  if (pathname === "/signup") return true;
  if (pathname === "/forgot-password") return true;
  if (pathname === "/reset-password") return true;
  if (pathname === "/unsubscribe") return true;
  if (pathname === "/confirm-email") return true;
  if (pathname === "/api/unsubscribe") return true;
  if (pathname === "/terms") return true;
  if (pathname === "/privacy") return true;
  if (pathname === "/accessibility") return true;
  if (pathname === "/status") return true;
  // SEO: crawler files and the public "/for/<slug>" landing pages.
  if (pathname === "/robots.txt") return true;
  if (pathname === "/sitemap.xml") return true;
  if (pathname.startsWith("/for/")) return true;
  // "We build your shop a website" offer, its terms and thank-you page.
  if (pathname === "/websites" || pathname.startsWith("/websites/")) return true;
  if (pathname.startsWith("/brand/")) return true;
  // Marketing demo videos + posters in public/videos (landing and /for pages).
  if (pathname.startsWith("/videos/")) return true;
  if (pathname === "/api/login") return true;
  if (pathname === "/logout") return true;
  // Public live-demo entry/exit (seeds + signs in as the demo owner).
  if (pathname === "/demo" || pathname.startsWith("/demo/")) return true;
  if (pathname.startsWith("/e/")) return true;
  if (pathname.startsWith("/p/")) return true;
  if (pathname.startsWith("/a/")) return true;
  if (pathname.startsWith("/q/")) return true;
  if (pathname.startsWith("/b/")) return true;
  if (pathname.startsWith("/store/")) return true;
  // Public no-login shop-intake QR flow (/i/<orgId>?k=<signed token>). The page
  // itself validates the org + HMAC token before showing the form, and the
  // intake server actions re-verify the token, so it's safe to expose here.
  if (pathname.startsWith("/i/")) return true;
  if (pathname.startsWith("/_next/")) return true;
  if (pathname.startsWith("/favicon")) return true;
  return false;
}
