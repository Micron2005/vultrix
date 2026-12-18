import assert from "node:assert/strict";
import test from "node:test";
import Stripe from "stripe";
import {
  connectAccountOwnsOrg,
  constructStripeEvent,
  stripeWebhookSecrets,
} from "./stripeWebhook";

const stripe = new Stripe("sk_test_dummy");

function signed(payload: string, secret: string): string {
  return stripe.webhooks.generateTestHeaderString({ payload, secret });
}

const payload = JSON.stringify({
  id: "evt_1",
  object: "event",
  type: "checkout.session.completed",
  data: { object: {} },
});

test("stripeWebhookSecrets returns the platform then Connect secret, skipping blanks", () => {
  assert.deepEqual(
    stripeWebhookSecrets({ STRIPE_WEBHOOK_SECRET: "whsec_a", STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_b" }),
    ["whsec_a", "whsec_b"],
  );
  assert.deepEqual(
    stripeWebhookSecrets({ STRIPE_WEBHOOK_SECRET: "whsec_a", STRIPE_CONNECT_WEBHOOK_SECRET: " " }),
    ["whsec_a"],
  );
  assert.deepEqual(stripeWebhookSecrets({}), []);
});

test("constructStripeEvent accepts a payload signed with either secret", () => {
  const secrets = ["whsec_platform", "whsec_connect"];
  for (const secret of secrets) {
    const event = constructStripeEvent(stripe, payload, signed(payload, secret), secrets);
    assert.equal(event.id, "evt_1");
  }
});

test("constructStripeEvent rejects a payload signed with an unknown secret", () => {
  assert.throws(() =>
    constructStripeEvent(
      stripe,
      payload,
      signed(payload, "whsec_other"),
      ["whsec_platform", "whsec_connect"],
    ),
  );
  assert.throws(() => constructStripeEvent(stripe, payload, "", []));
});

test("connectAccountOwnsOrg only trusts a connected account for its own org", () => {
  assert.equal(connectAccountOwnsOrg(undefined, null), true);
  assert.equal(connectAccountOwnsOrg("acct_1", "acct_1"), true);
  assert.equal(connectAccountOwnsOrg("acct_1", "acct_2"), false);
  assert.equal(connectAccountOwnsOrg("acct_1", null), false);
});
