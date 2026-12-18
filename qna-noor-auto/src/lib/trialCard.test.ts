import { test } from "node:test";
import assert from "node:assert/strict";
import { needsCardBanner, subscriptionHasPaymentMethod } from "./trialCard";

test("subscriptionHasPaymentMethod sees a default card or source", () => {
  assert.equal(subscriptionHasPaymentMethod({ default_payment_method: null }), false);
  assert.equal(subscriptionHasPaymentMethod({}), false);
  assert.equal(subscriptionHasPaymentMethod({ default_payment_method: "pm_1" }), true);
  assert.equal(subscriptionHasPaymentMethod({ default_source: "card_1" }), true);
});

test("needsCardBanner only for no-card trials that are running or lapsed", () => {
  const base = { billingExempt: false, hasPaymentMethod: false };
  assert.equal(needsCardBanner({ ...base, subscriptionStatus: "trialing" }), true);
  assert.equal(needsCardBanner({ ...base, subscriptionStatus: "past_due" }), true);
  assert.equal(needsCardBanner({ ...base, subscriptionStatus: "active" }), false);
  assert.equal(needsCardBanner({ ...base, subscriptionStatus: "canceled" }), false);
  assert.equal(needsCardBanner({ ...base, subscriptionStatus: null }), false);
  assert.equal(
    needsCardBanner({ ...base, hasPaymentMethod: true, subscriptionStatus: "trialing" }),
    false,
  );
  assert.equal(
    needsCardBanner({ ...base, billingExempt: true, subscriptionStatus: "trialing" }),
    false,
  );
});
