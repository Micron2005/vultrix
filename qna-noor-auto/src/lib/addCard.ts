import type Stripe from "stripe";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

/**
 * Finish a Checkout session in setup mode (the "Add a card" flow for trials
 * that started without one): make the new card the customer's and the
 * subscription's default, try any invoice that's already waiting, and mark the
 * org as having a card. Idempotent, so the success redirect and the webhook
 * can both run it.
 *
 * `expectOrgId`, when given, must match the session's org (the redirect passes
 * the signed-in user's org so one account can't finish another's session).
 */
export async function applyAddCardSession(
  session: Stripe.Checkout.Session,
  expectOrgId?: string,
): Promise<{ ok: boolean; orgId?: string }> {
  if (session.mode !== "setup" || session.metadata?.kind !== "add_card") {
    return { ok: false };
  }
  const orgId = session.metadata?.orgId;
  if (!orgId || (expectOrgId && expectOrgId !== orgId)) return { ok: false };

  const org = await db.organization.findUnique({ where: { id: orgId } });
  const customerId =
    typeof session.customer === "string"
      ? session.customer
      : (session.customer?.id ?? null);
  if (!org?.stripeCustomerId || org.stripeCustomerId !== customerId) {
    return { ok: false };
  }

  const stripe = getStripe();
  const setupIntent =
    typeof session.setup_intent === "string"
      ? await stripe.setupIntents.retrieve(session.setup_intent)
      : session.setup_intent;
  const pm = setupIntent?.payment_method;
  const paymentMethodId = typeof pm === "string" ? pm : pm?.id;
  if (!paymentMethodId || setupIntent?.status !== "succeeded") {
    return { ok: false };
  }

  await stripe.customers.update(customerId, {
    invoice_settings: { default_payment_method: paymentMethodId },
  });

  if (org.stripeSubscriptionId) {
    const sub = await stripe.subscriptions.update(org.stripeSubscriptionId, {
      default_payment_method: paymentMethodId,
    });
    // The trial already ended without a card: collect the open invoice now
    // instead of waiting for Stripe's next retry.
    if (sub.status === "past_due" || sub.status === "unpaid") {
      const invoiceId =
        typeof sub.latest_invoice === "string"
          ? sub.latest_invoice
          : sub.latest_invoice?.id;
      if (invoiceId) {
        await stripe.invoices
          .pay(invoiceId, { payment_method: paymentMethodId })
          .catch(() => undefined); // the webhook reports a failed charge
      }
    }
  }

  await db.organization.update({
    where: { id: orgId },
    data: { hasPaymentMethod: true },
  });
  return { ok: true, orgId };
}
