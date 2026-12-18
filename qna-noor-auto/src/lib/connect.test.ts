import assert from "node:assert/strict";
import test from "node:test";
import { onlinePaymentLockKey } from "./connect";

test("onlinePaymentLockKey is the same for the webhook and the success redirect", () => {
  // Both fulfillment paths pass the same RO id and PaymentIntent reference for
  // one charge, so they must lock on the same key.
  assert.equal(
    onlinePaymentLockKey("ro_1", "pi_123"),
    onlinePaymentLockKey("ro_1", "pi_123"),
  );
});

test("onlinePaymentLockKey differs per repair order and per charge", () => {
  assert.notEqual(onlinePaymentLockKey("ro_1", "pi_123"), onlinePaymentLockKey("ro_2", "pi_123"));
  assert.notEqual(onlinePaymentLockKey("ro_1", "pi_123"), onlinePaymentLockKey("ro_1", "pi_456"));
  // A bulk allocation reference includes the RO id; it must not collide with
  // a different RO's single-payment key.
  assert.notEqual(
    onlinePaymentLockKey("ro_1", "pi_123:ro_2"),
    onlinePaymentLockKey("ro_2", "pi_123"),
  );
});
