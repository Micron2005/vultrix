// Database side of referrals: give an account its share code, and resolve a
// code from a signup link to the referring account. Pure helpers live in
// ./referral.

import { db } from "@/lib/db";
import { generateReferralCode, normalizeReferralCode } from "@/lib/referral";

function isUniqueViolation(e: unknown): boolean {
  return (
    !!e &&
    typeof e === "object" &&
    "code" in e &&
    (e as { code?: string }).code === "P2002"
  );
}

/**
 * The account's referral code, creating one on first use. Retries on the rare
 * collision with another account's code.
 */
export async function ensureReferralCode(orgId: string): Promise<string | null> {
  const org = await db.organization.findUnique({
    where: { id: orgId },
    select: { name: true, referralCode: true },
  });
  if (!org) return null;
  if (org.referralCode) return org.referralCode;

  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateReferralCode(org.name);
    try {
      // Only fill it if still empty, so two concurrent page loads agree.
      const result = await db.organization.updateMany({
        where: { id: orgId, referralCode: null },
        data: { referralCode: code },
      });
      if (result.count === 0) {
        const current = await db.organization.findUnique({
          where: { id: orgId },
          select: { referralCode: true },
        });
        return current?.referralCode ?? null;
      }
      return code;
    } catch (e) {
      if (isUniqueViolation(e)) continue;
      throw e;
    }
  }
  return null;
}

/** The referring account for a code from a signup link, if it exists. */
export async function findReferrer(
  rawCode: unknown,
): Promise<{ id: string; name: string } | null> {
  const code = normalizeReferralCode(rawCode);
  if (!code) return null;
  return db.organization.findUnique({
    where: { referralCode: code },
    select: { id: true, name: true },
  });
}
