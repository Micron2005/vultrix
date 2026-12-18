/**
 * Sanitize a post-login `next` destination so it can only point back into
 * this app. Anything else falls back to "/".
 *
 * A plain `startsWith("/")` check is not enough: browsers treat `//host` and
 * `/\host` as protocol-relative URLs, so `?next=//evil.com` would redirect a
 * freshly signed-in user off-site (open redirect → phishing).
 */
export function safeNext(next: string | null | undefined): string {
  if (typeof next !== "string" || !next) return "/";
  // Must be an absolute path on this origin.
  if (!next.startsWith("/")) return "/";
  // Reject protocol-relative forms and any backslash / control characters,
  // which browsers normalize in surprising ways (e.g. "/\evil.com").
  if (next.startsWith("//")) return "/";
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return "/";

  // Final guard: resolve against a dummy origin and confirm it stays there.
  const base = "http://safe-next.invalid";
  let resolved: URL;
  try {
    resolved = new URL(next, base);
  } catch {
    return "/";
  }
  if (resolved.origin !== base) return "/";

  const path = `${resolved.pathname}${resolved.search}${resolved.hash}`;
  // Don't bounce back to the login page itself.
  if (resolved.pathname === "/login" || resolved.pathname.startsWith("/login/")) {
    return "/";
  }
  return path;
}
