import type Stripe from "stripe";

/**
 * Signing secrets accepted by /api/stripe/webhook.
 *
 * Stripe gives every webhook endpoint its own secret. We run two endpoints at
 * the same URL:
 *   - STRIPE_WEBHOOK_SECRET: the platform ("Your account") endpoint, which
 *     receives subscription billing events for Vultrix itself.
 *   - STRIPE_CONNECT_WEBHOOK_SECRET: the Connect endpoint, which receives
 *     events from shops' connected accounts (customer invoice payments,
 *     storefront orders, onboarding status). Without it those events never
 *     reach us and payments are only recorded if the customer's browser makes
 *     it back to the success page.
 */
export function stripeWebhookSecrets(
  env: Record<string, string | undefined> = process.env,
): string[] {
  return [env.STRIPE_WEBHOOK_SECRET, env.STRIPE_CONNECT_WEBHOOK_SECRET]
    .map((secret) => secret?.trim())
    .filter((secret): secret is string => Boolean(secret));
}

/**
 * Verify a webhook payload against each accepted secret in turn. Throws the
 * last verification error if none match.
 */
export function constructStripeEvent(
  stripe: Pick<Stripe, "webhooks">,
  body: string,
  signature: string,
  secrets: string[],
): Stripe.Event {
  let lastError: unknown = new Error("no webhook secret configured");
  for (const secret of secrets) {
    try {
      return stripe.webhooks.constructEvent(body, signature, secret);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/**
 * A Connect event names the connected account it came from (`event.account`).
 * Only trust its session metadata if that account really belongs to the org
 * the metadata points at, so one shop's account can never record payments or
 * cancel orders on another shop's records.
 */
export function connectAccountOwnsOrg(
  eventAccount: string | null | undefined,
  orgConnectAccountId: string | null | undefined,
): boolean {
  if (!eventAccount) return true; // platform event, not from a connected account
  return Boolean(orgConnectAccountId) && orgConnectAccountId === eventAccount;
}
