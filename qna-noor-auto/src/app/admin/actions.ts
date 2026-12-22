"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { requireSuperadmin } from "@/lib/session";
import { billingConfigured, getStripe } from "@/lib/stripe";
import {
  cancelSubscriptionForFreeAccount,
  restartSubscription,
  subscriptionIsDead,
  syncSubscriptionToOrg,
  TRIAL_DAYS,
} from "@/lib/billing";
import { sanitizeFeatureKeys } from "@/lib/features";

const DAY_MS = 24 * 60 * 60 * 1000;
const INCIDENT_STATES = [
  "INVESTIGATING",
  "IDENTIFIED",
  "MONITORING",
  "RESOLVED",
  "MAINTENANCE",
] as const;
const INCIDENT_SEVERITIES = ["MINOR", "MAJOR", "MAINTENANCE"] as const;

function back(params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(`/admin${qs ? `?${qs}` : ""}`);
}

function backStatus(params: Record<string, string>): never {
  const qs = new URLSearchParams(params).toString();
  redirect(`/admin/status${qs ? `?${qs}` : ""}`);
}

function revalidateStatusPages() {
  revalidatePath("/admin/status");
  revalidatePath("/status");
}

/**
 * Create a new business (Organization) plus its first OWNER login in one step.
 * Platform-admin only. The owner can then sign in and add their own staff.
 */
export async function createBusiness(formData: FormData) {
  await requireSuperadmin();

  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim();
  const usernameLower = username.toLowerCase();
  const password = String(formData.get("password") ?? "");
  const accountTypeRaw = String(formData.get("accountType") ?? "AUTO_SHOP")
    .trim()
    .toUpperCase();
  const accountType =
    accountTypeRaw === "BUSINESS" || accountTypeRaw === "PERSONAL"
      ? accountTypeRaw
      : "AUTO_SHOP";
  const invoices = formData.get("invoices") === "on";
  const features = sanitizeFeatureKeys(
    accountType,
    invoices ? ["invoices"] : [],
  );

  if (!name) back({ error: "Account name is required." });
  if (!/^[a-z0-9._-]{3,}$/i.test(username)) {
    back({ error: "Owner username must be 3+ characters (letters, numbers, . _ -)." });
  }
  if (password.length < 6) {
    back({ error: "Owner password must be at least 6 characters." });
  }

  // Username is globally unique across all businesses; check before creating
  // the org so we don't leave an org with no owner login.
  const existing = await db.user.findUnique({ where: { usernameLower } });
  if (existing) back({ error: "That username is already taken." });

  const org = await db.organization.create({
    data: {
      name,
      status: "ACTIVE",
      accountType,
      features,
    },
  });

  try {
    await db.user.create({
      data: {
        username,
        usernameLower,
        passwordHash: hashPassword(password),
        role: "OWNER",
        orgId: org.id,
      },
    });
  } catch (e: unknown) {
    // Race: username taken between the check and the insert. Roll back the org
    // so we never leave a business that no one can sign in to.
    await db.organization.delete({ where: { id: org.id } });
    if (
      e &&
      typeof e === "object" &&
      "code" in e &&
      (e as { code?: string }).code === "P2002"
    ) {
      back({ error: "That username is already taken." });
    }
    throw e;
  }

  revalidatePath("/admin");
  back({ saved: "created" });
}

/**
 * Reset a login's password directly (platform-admin only). This is the
 * email-free recovery path: when a shop owner is locked out and email delivery
 * is unavailable, the SUPERADMIN can set a new password here and share it.
 * Access is gated behind requireSuperadmin(), so only the platform operator can
 * do it.
 */
export async function adminResetUserPassword(formData: FormData) {
  await requireSuperadmin();

  const userId = String(formData.get("userId") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!userId) back({ error: "Missing user." });
  if (password.length < 6) {
    back({ error: "New password must be at least 6 characters." });
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true },
  });
  if (!user) back({ error: "That login no longer exists." });

  await db.$transaction([
    db.user.update({
      where: { id: userId },
      data: { passwordHash: hashPassword(password) },
    }),
    // Clear any outstanding self-serve reset codes for this user.
    db.passwordResetToken.deleteMany({ where: { userId } }),
  ]);

  revalidatePath("/admin");
  back({ saved: "password-reset" });
}

/**
 * Put a business on hold (SUSPENDED) or reactivate it (ACTIVE). A suspended
 * business's users can't sign in — used when a payment fails.
 */
export async function setBusinessStatus(formData: FormData) {
  await requireSuperadmin();

  const orgId = String(formData.get("orgId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (status !== "ACTIVE" && status !== "SUSPENDED") {
    back({ error: "Unknown status." });
  }

  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org) back({ error: "Business not found." });

  const deadSubscription = subscriptionIsDead(org.subscriptionStatus);
  const hasFutureTrial = Boolean(
    org.trialEndsAt && org.trialEndsAt > new Date(),
  );
  await db.organization.update({ where: { id: orgId }, data: { status } });
  if (
    status === "ACTIVE" &&
    !org.billingExempt &&
    deadSubscription &&
    !hasFutureTrial
  ) {
    revalidatePath("/admin");
    back({ saved: "reactivated-no-sub" });
  }
  if (
    status === "ACTIVE" &&
    !org.billingExempt &&
    org.stripeCustomerId &&
    deadSubscription &&
    hasFutureTrial &&
    billingConfigured()
  ) {
    try {
      await restartSubscription(orgId, org.trialEndsAt);
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "message" in e
          ? String((e as { message?: string }).message)
          : "Stripe error";
      back({
        error: `Reactivated locally, but couldn't restart the subscription in Stripe: ${msg}`,
      });
    }
  }
  revalidatePath("/admin");
  back({ saved: status === "SUSPENDED" ? "suspended" : "reactivated" });
}

export async function setFreeAccount(formData: FormData) {
  await requireSuperadmin();

  const orgId = String(formData.get("orgId") ?? "");
  const free = String(formData.get("free") ?? "");
  if (free !== "on" && free !== "off") {
    back({ error: "Unknown free-account setting." });
  }

  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org) back({ error: "Business not found." });

  if (free === "on") {
    if (org.stripeSubscriptionId && !billingConfigured()) {
      back({ error: "Billing isn't configured, so the Stripe subscription can't be canceled." });
    }
    await db.organization.update({
      where: { id: orgId },
      data: { billingExempt: true, status: "ACTIVE", pastDueSince: null },
    });

    if (org.stripeSubscriptionId) {
      try {
        await cancelSubscriptionForFreeAccount(org.stripeSubscriptionId);
      } catch (e: unknown) {
        const msg =
          e instanceof Error ? e.message : "Stripe error";
        await db.organization.update({
          where: { id: orgId },
          data: {
            billingExempt: false,
            status: org.status,
            pastDueSince: org.pastDueSince,
          },
        });
        back({
          error: `Couldn't cancel the Stripe subscription: ${msg}`,
        });
      }
    }

    await db.organization.update({
      where: { id: orgId },
      data: {
        stripeSubscriptionId: null,
        subscriptionStatus: null,
        trialEndsAt: null,
        currentPeriodEnd: null,
      },
    });
  } else {
    await db.organization.update({
      where: { id: orgId },
      data: { billingExempt: false },
    });

    if (org.billingExempt && org.stripeCustomerId && billingConfigured()) {
      try {
        await restartSubscription(
          orgId,
          new Date(Date.now() + TRIAL_DAYS * DAY_MS),
        );
      } catch (e: unknown) {
        const msg =
          e instanceof Error ? e.message : "Stripe error";
        back({ error: `Couldn't restart the Stripe subscription: ${msg}` });
      }
    }
  }

  revalidatePath("/admin");
  back({ saved: free === "on" ? "free-on" : "free-off" });
}

/**
 * Turn the sales calling workspace (/calls) on or off for one account. Meant
 * only for Vultrix's own sales account, so the shared call list never shows in
 * a customer's account.
 */
export async function setSalesCalls(formData: FormData) {
  await requireSuperadmin();
  const orgId = String(formData.get("orgId") ?? "");
  const enabled = String(formData.get("enabled") ?? "");
  if (enabled !== "on" && enabled !== "off") back({ error: "Unknown setting." });
  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org) back({ error: "Business not found." });
  await db.organization.update({
    where: { id: orgId },
    data: { salesCallsEnabled: enabled === "on" },
  });
  revalidatePath("/admin");
  back({ saved: enabled === "on" ? "sales-on" : "sales-off" });
}

/** Rename a business (its on-screen shop name). */
export async function renameBusiness(formData: FormData) {
  await requireSuperadmin();

  const orgId = String(formData.get("orgId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) back({ error: "Business name is required." });

  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org) back({ error: "Business not found." });

  await db.organization.update({ where: { id: orgId }, data: { name } });
  revalidatePath("/admin");
  back({ saved: "renamed" });
}

/**
 * Permanently delete a business and ALL of its data (logins, customers,
 * vehicles, repair orders, payments, inventory, …) via cascading deletes.
 * Guarded by a typed-name confirmation so it can't happen by accident.
 */
export async function deleteBusiness(formData: FormData) {
  await requireSuperadmin();

  const orgId = String(formData.get("orgId") ?? "");
  const confirmName = String(formData.get("confirmName") ?? "").trim();

  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org) back({ error: "Business not found." });

  if (confirmName !== org.name) {
    back({ error: "Type the exact business name to confirm deletion." });
  }

  // RepairOrder -> Customer/Vehicle FKs are ON DELETE RESTRICT, so the cascade
  // from Organization -> Customer would fail while repair orders still point at
  // those customers. Delete the org's repair orders first (their own children
  // cascade), then drop the org (cascading the rest). One transaction so a
  // failure can't leave a half-deleted business.
  await db.$transaction([
    db.repairOrder.deleteMany({ where: { orgId } }),
    db.organization.delete({ where: { id: orgId } }),
  ]);
  revalidatePath("/admin");
  back({ saved: "deleted" });
}

/**
 * Extend a business's free trial, e.g. to give a customer extra free time or to
 * fix one who signed up under an old shorter default. Superadmin only.
 *
 * `days` (default TRIAL_DAYS, the standard one-month trial) and `from`
 * ("signup" | "today") control the new trial end. "signup" gives an early adopter the SAME total runway a current promo
 * signup gets (createdAt + days); "today" is more generous (now + days). We
 * never set the trial end in the past.
 *
 * Stripe is the source of truth: when the org already has a subscription we
 * push the new `trial_end` to Stripe (no proration) and mirror it back. If the
 * org has no subscription yet (signed up but never completed checkout) we just
 * set the local trial window so their access continues.
 */
export async function extendTrial(formData: FormData) {
  await requireSuperadmin();

  const orgId = String(formData.get("orgId") ?? "");
  const days = Math.max(1, Math.round(Number(formData.get("days")) || TRIAL_DAYS));
  const from = String(formData.get("from") ?? "signup");

  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org) back({ error: "Business not found." });
  if (org.billingExempt) {
    back({
      error:
        "This is a free account — it isn't billed, so there's no trial to extend.",
    });
  }

  const base = from === "today" ? Date.now() : org.createdAt.getTime();
  let endMs = base + days * DAY_MS;
  // Guard against a trial end in the past (old signup): give at least `days`
  // from now so the extension always lands in the future.
  if (endMs <= Date.now()) endMs = Date.now() + days * DAY_MS;
  const trialEnd = new Date(endMs);

  if (org.stripeSubscriptionId) {
    try {
      const stripe = getStripe();
      const existing = await stripe.subscriptions.retrieve(
        org.stripeSubscriptionId,
      );
      if (subscriptionIsDead(existing.status)) {
        await restartSubscription(orgId, trialEnd);
      } else {
        const sub = await stripe.subscriptions.update(org.stripeSubscriptionId, {
          trial_end: Math.floor(trialEnd.getTime() / 1000),
          proration_behavior: "none",
        });
        await syncSubscriptionToOrg(orgId, sub);
      }
    } catch (e: unknown) {
      const msg =
        e && typeof e === "object" && "message" in e
          ? String((e as { message?: string }).message)
          : "Stripe error";
      back({ error: `Couldn't extend the trial in Stripe: ${msg}` });
    }
  } else {
    await db.organization.update({
      where: { id: orgId },
      data: {
        subscriptionStatus: "trialing",
        trialEndsAt: trialEnd,
        status: "ACTIVE",
      },
    });
  }

  revalidatePath("/admin");
  back({ saved: "trial-extended" });
}

export async function createStatusIncident(formData: FormData) {
  await requireSuperadmin();

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const stateRaw = String(formData.get("state") ?? "INVESTIGATING")
    .trim()
    .toUpperCase();
  const severityRaw = String(formData.get("severity") ?? "MINOR")
    .trim()
    .toUpperCase();
  const state = INCIDENT_STATES.includes(
    stateRaw as (typeof INCIDENT_STATES)[number],
  )
    ? stateRaw
    : "INVESTIGATING";
  const severity = INCIDENT_SEVERITIES.includes(
    severityRaw as (typeof INCIDENT_SEVERITIES)[number],
  )
    ? severityRaw
    : "MINOR";

  if (!title) backStatus({ error: "Incident title is required." });

  await db.statusIncident.create({
    data: {
      title,
      body,
      state,
      severity,
      resolvedAt: state === "RESOLVED" ? new Date() : null,
    },
  });
  revalidateStatusPages();
  backStatus({ notice: "incident-created" });
}

export async function updateStatusIncident(formData: FormData) {
  await requireSuperadmin();

  const id = String(formData.get("id") ?? "").trim();
  const stateRaw = String(formData.get("state") ?? "INVESTIGATING")
    .trim()
    .toUpperCase();
  const state = INCIDENT_STATES.includes(
    stateRaw as (typeof INCIDENT_STATES)[number],
  )
    ? stateRaw
    : "INVESTIGATING";
  const incident = await db.statusIncident.findUnique({ where: { id } });
  if (!incident) backStatus({ error: "Incident not found." });

  await db.statusIncident.update({
    where: { id },
    data: {
      state,
      resolvedAt: state === "RESOLVED" ? incident.resolvedAt ?? new Date() : null,
    },
  });
  revalidateStatusPages();
  backStatus({ notice: "incident-updated" });
}

export async function resolveStatusIncident(formData: FormData) {
  await requireSuperadmin();

  const id = String(formData.get("id") ?? "").trim();
  const incident = await db.statusIncident.findUnique({ where: { id } });
  if (!incident) backStatus({ error: "Incident not found." });

  await db.statusIncident.update({
    where: { id },
    data: { state: "RESOLVED", resolvedAt: new Date() },
  });
  revalidateStatusPages();
  backStatus({ notice: "incident-resolved" });
}

export async function deleteStatusIncident(formData: FormData) {
  await requireSuperadmin();

  const id = String(formData.get("id") ?? "").trim();
  const incident = await db.statusIncident.findUnique({ where: { id } });
  if (!incident) backStatus({ error: "Incident not found." });

  await db.statusIncident.delete({ where: { id } });
  revalidateStatusPages();
  backStatus({ notice: "incident-deleted" });
}
