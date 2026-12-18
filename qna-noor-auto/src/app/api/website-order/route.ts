// Public order + intake endpoint for the "website for your shop" offer
// (/websites). PAID orders get a Stripe Checkout session for $350 on the
// platform account (metadata.kind = "website"); the Stripe webhook marks them
// paid. PROMO (free) orders are saved for review while free slots remain.

import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { escapeHtml, sendEmail } from "@/lib/email";
import { baseUrl } from "@/lib/requestUrl";
import { billingConfigured, getStripe } from "@/lib/stripe";
import {
  formatUsd,
  freeSlotsLeft,
  SLOT_HOLDING_STATUSES,
  parseWebsiteOrder,
  WEBSITE_FREE_VULTRIX_MONTHS,
  WEBSITE_PRICE_CENTS,
  WEBSITE_TERMS_VERSION,
} from "@/lib/websiteOffer";

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = parseWebsiteOrder(raw);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 422 });
  }
  const { acceptTerms: _terms, acceptPromo: _promo, ...input } = parsed.data;
  void _terms;
  void _promo;

  if (input.plan === "PROMO") {
    const taken = await db.websiteOrder.count({
      where: { plan: "PROMO", status: { in: SLOT_HOLDING_STATUSES } },
    });
    if (freeSlotsLeft(taken) === 0) {
      return NextResponse.json(
        {
          error:
            "The free websites are all taken. You can still order the $350 package.",
        },
        { status: 409 },
      );
    }
  }

  if (input.plan === "PAID" && !billingConfigured()) {
    return NextResponse.json(
      { error: "Online payment isn't available right now. Please call or email us." },
      { status: 503 },
    );
  }

  const order = await db.websiteOrder.create({
    data: {
      ...input,
      status: input.plan === "PAID" ? "AWAITING_PAYMENT" : "NEW",
      amountCents: input.plan === "PAID" ? WEBSITE_PRICE_CENTS : 0,
      termsVersion: WEBSITE_TERMS_VERSION,
      termsAcceptedAt: new Date(),
    },
  });

  if (input.plan === "PROMO") {
    await notifyOwner(order.id, "New FREE website request (promotion)", input).catch(
      (e) => console.error("[website-order] notify error:", e),
    );
    return NextResponse.json({ ok: true, redirect: `/websites/thanks?plan=promo` });
  }

  const origin = baseUrl(req);
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    // Cards only: delayed methods (bank debits) would complete the session
    // before the money settles, and this flow only records paid sessions.
    payment_method_types: ["card"],
    customer_email: input.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: WEBSITE_PRICE_CENTS,
          product_data: {
            name: "Shop website package",
            description: `Website built for ${input.shopName}, first-year domain and hosting, plus ${WEBSITE_FREE_VULTRIX_MONTHS} months of Vultrix free.`,
          },
        },
      },
    ],
    metadata: { kind: "website", websiteOrderId: order.id },
    payment_intent_data: { metadata: { kind: "website", websiteOrderId: order.id } },
    success_url: `${origin}/websites/thanks?plan=paid`,
    cancel_url: `${origin}/websites?canceled=1`,
  });
  await db.websiteOrder.update({
    where: { id: order.id },
    data: { stripeSessionId: session.id },
  });
  await notifyOwner(
    order.id,
    `Website order started (${formatUsd(WEBSITE_PRICE_CENTS)}, not paid yet)`,
    input,
  ).catch((e) => console.error("[website-order] notify error:", e));

  return NextResponse.json({ ok: true, redirect: session.url });
}

async function notifyOwner(
  orderId: string,
  subject: string,
  o: Record<string, string | boolean>,
): Promise<void> {
  const to = process.env.LEADS_NOTIFY_EMAIL;
  if (!to) return;
  const rows = Object.entries(o)
    .filter(([, v]) => v !== "" && v !== false)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#71717a;vertical-align:top">${escapeHtml(k)}</td><td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(String(v))}</td></tr>`,
    )
    .join("");
  await sendEmail({
    kind: "website_order_notify",
    orgId: null,
    to,
    replyTo: String(o.email),
    subject: `${subject}: ${String(o.shopName)}`,
    html: `<div style="font:14px system-ui,sans-serif;max-width:600px"><h2>${escapeHtml(subject)}</h2><table>${rows}</table><p style="color:#a1a1aa">Order ${escapeHtml(orderId)}. Manage it in Admin &gt; Websites.</p></div>`,
  });
}
