import assert from "node:assert/strict";
import test from "node:test";
import { shouldSendTrialReminder, trialReminderEmail } from "./trialReminder";

const now = new Date("2026-12-18T12:00:00Z");
const base = {
  billingExempt: false,
  subscriptionStatus: "trialing",
  trialEndsAt: new Date("2026-12-23T12:00:00Z"),
  trialReminderSentAt: null,
};

test("reminder goes out within 7 days of trial end, once", () => {
  assert.equal(shouldSendTrialReminder(base, now), true);
  assert.equal(
    shouldSendTrialReminder({ ...base, trialEndsAt: new Date("2027-01-10T12:00:00Z") }, now),
    false,
  );
  assert.equal(shouldSendTrialReminder({ ...base, trialReminderSentAt: now }, now), false);
  assert.equal(shouldSendTrialReminder({ ...base, subscriptionStatus: "active" }, now), false);
  assert.equal(shouldSendTrialReminder({ ...base, billingExempt: true }, now), false);
  assert.equal(
    shouldSendTrialReminder({ ...base, trialEndsAt: new Date("2026-12-17T12:00:00Z") }, now),
    false,
  );
});

test("email states date, price and how to cancel", () => {
  const args = {
    brand: "Vultrix",
    businessName: "Joe's <Garage>",
    trialEndsAt: new Date("2026-12-23T17:00:00Z"),
    monthlyPrice: 35,
    hasPaymentMethod: true,
    billingUrl: "https://vultrix.net/billing",
    supportEmail: "support@vultrix.net",
  };
  const withCard = trialReminderEmail(args);
  assert.match(withCard.subject, /December 23, 2026/);
  assert.match(withCard.html, /\$35\/month/);
  assert.match(withCard.html, /Cancel subscription/);
  assert.match(withCard.html, /Joe&#39;s &lt;Garage&gt;/);
  const noCard = trialReminderEmail({ ...args, hasPaymentMethod: false });
  assert.match(noCard.html, /will not be charged/);
});

test("email uses the business's time zone with time and zone label", () => {
  const args = {
    brand: "Vultrix",
    businessName: "LA Detail",
    // 07:00 UTC Jan 18 is 11 PM Jan 17 in Los Angeles.
    trialEndsAt: new Date("2027-01-18T07:00:00Z"),
    monthlyPrice: 25,
    hasPaymentMethod: true,
    billingUrl: "https://vultrix.net/billing",
    supportEmail: "support@vultrix.net",
    timeZone: "America/Los_Angeles",
  };
  const la = trialReminderEmail(args);
  assert.match(la.subject, /January 17, 2027/);
  assert.match(la.html, /January 17, 2027 at 11:00\sPM PST/);
  const bad = trialReminderEmail({ ...args, timeZone: "Not/AZone" });
  assert.match(bad.subject, /January 18, 2027/);
});

test("unknown card state makes no no-charge promise", () => {
  const r = trialReminderEmail({
    brand: "Vultrix",
    businessName: "Shop",
    trialEndsAt: new Date("2026-12-23T17:00:00Z"),
    monthlyPrice: 35,
    hasPaymentMethod: null,
    billingUrl: "https://vultrix.net/billing",
    supportEmail: "support@vultrix.net",
  });
  assert.match(r.html, /If a card is saved/);
  assert.match(r.html, /Cancel subscription/);
});
