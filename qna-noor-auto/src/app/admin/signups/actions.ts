"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSuperadmin } from "@/lib/session";
import { billingConfigured, getStripe } from "@/lib/stripe";
import { priceForAccount } from "@/lib/billing";
import { referralEarned } from "@/lib/referral";

function back(params: Record<string, string>): never {
  const qs = new URLSearchParams({ range: "all", ...params }).toString();
  redirect(`/admin/signups?${qs}`);
}

/**
 * Give the referrer one free month for a referred shop that is now paying:
 * a Stripe customer-balance credit worth one month of the referrer's plan,
 * which Stripe takes off their next invoice. Runs once per referred shop.
 */
export async function giveReferralCredit(formData: FormData) {
  await requireSuperadmin();
  const referredId = String(formData.get("referredOrgId") ?? "");
  if (!referredId) back({ error: "Missing shop." });

  const referred = await db.organization.findUnique({
    where: { id: referredId },
    select: {
      id: true,
      name: true,
      referredByOrgId: true,
      referralRewardedAt: true,
      subscriptionStatus: true,
      billingExempt: true,
    },
  });
  if (!referred?.referredByOrgId) back({ error: "That shop has no referrer." });
  if (referred.referralRewardedAt) back({ error: "Already credited." });
  if (!referralEarned(referred)) {
    back({ error: `${referred.name} isn't paying yet.` });
  }

  const referrer = await db.organization.findUnique({
    where: { id: referred.referredByOrgId },
    select: {
      id: true,
      name: true,
      accountType: true,
      features: true,
      billingExempt: true,
      stripeCustomerId: true,
    },
  });
  if (!referrer) back({ error: "The referring account no longer exists." });

  // Claim the reward first so a double click can't credit twice.
  const claimed = await db.organization.updateMany({
    where: { id: referred.id, referralRewardedAt: null },
    data: { referralRewardedAt: new Date() },
  });
  if (claimed.count === 0) back({ error: "Already credited." });

  // Free accounts aren't billed, so there's nothing to credit: just record it.
  if (referrer.billingExempt || !referrer.stripeCustomerId) {
    revalidatePath("/admin/signups");
    back({
      notice: `Marked as rewarded. ${referrer.name} isn't billed through Stripe, so no credit was applied.`,
    });
  }
  if (!billingConfigured()) {
    await db.organization.update({
      where: { id: referred.id },
      data: { referralRewardedAt: null },
    });
    back({ error: "Stripe isn't configured." });
  }

  const dollars = priceForAccount(
    referrer.accountType,
    referrer.features.includes("invoices"),
  );
  try {
    await getStripe().customers.createBalanceTransaction(
      referrer.stripeCustomerId,
      {
        amount: -Math.round(dollars * 100),
        currency: "usd",
        description: `Referral credit: ${referred.name} became a paying customer`,
        metadata: { referredOrgId: referred.id },
      },
      // Stripe-side guard against a second credit for the same referral.
      { idempotencyKey: `referral-credit-${referred.id}` },
    );
  } catch (e) {
    console.error("[referral] credit failed:", e);
    await db.organization.update({
      where: { id: referred.id },
      data: { referralRewardedAt: null },
    });
    back({ error: "Stripe didn't accept the credit. Nothing was applied." });
  }

  revalidatePath("/admin/signups");
  back({
    notice: `Gave ${referrer.name} a $${dollars} credit (one free month) for referring ${referred.name}.`,
  });
}
