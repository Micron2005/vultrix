import type Stripe from "stripe";
import { db } from "@/lib/db";

// Stripe webhook side of the website offer (see src/app/api/website-order).
// Only platform events count: a "website" session from a connected account
// is ignored, so a shop can't mark someone's order paid from its own account.

export async function recordWebsiteOrderPayment(
  session: Stripe.Checkout.Session,
  eventAccount: string | null | undefined,
): Promise<void> {
  if (eventAccount) return;
  const id = session.metadata?.websiteOrderId;
  if (!id || session.payment_status !== "paid") return;
  await db.websiteOrder.updateMany({
    where: { id, stripeSessionId: session.id, paidAt: null },
    data: {
      status: "PAID",
      paidAt: new Date(),
      amountCents: session.amount_total ?? undefined,
    },
  });
}

export async function expireWebsiteOrder(
  session: Stripe.Checkout.Session,
  eventAccount: string | null | undefined,
): Promise<void> {
  if (eventAccount) return;
  const id = session.metadata?.websiteOrderId;
  if (!id) return;
  await db.websiteOrder.updateMany({
    where: { id, stripeSessionId: session.id, status: "AWAITING_PAYMENT" },
    data: { status: "CANCELED" },
  });
}
