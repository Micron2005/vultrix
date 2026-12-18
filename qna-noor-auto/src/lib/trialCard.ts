// Pure helpers for trials that start without a card. Framework-free so they
// stay unit-testable.

/** True when Stripe has a card on the subscription to charge at trial end. */
export function subscriptionHasPaymentMethod(sub: {
  default_payment_method?: unknown;
  default_source?: unknown;
}): boolean {
  return Boolean(sub.default_payment_method || sub.default_source);
}

/** Show the "add a card" banner: a no-card trial that's running or just lapsed. */
export function needsCardBanner(org: {
  billingExempt: boolean;
  hasPaymentMethod: boolean;
  subscriptionStatus: string | null;
}): boolean {
  if (org.billingExempt || org.hasPaymentMethod) return false;
  return (
    org.subscriptionStatus === "trialing" ||
    org.subscriptionStatus === "past_due" ||
    org.subscriptionStatus === "unpaid"
  );
}
