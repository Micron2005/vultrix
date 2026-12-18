import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatUtm,
  generateReferralCode,
  heardAboutLabel,
  normalizeReferralCode,
  referralEarned,
  referralLink,
  sanitizeDetail,
  sanitizeHeardAbout,
  sanitizeUtm,
} from "./referral";

test("sanitizeHeardAbout accepts known answers only", () => {
  assert.equal(sanitizeHeardAbout("Reddit"), "reddit");
  assert.equal(sanitizeHeardAbout(" referral "), "referral");
  assert.equal(sanitizeHeardAbout("myspace"), null);
  assert.equal(sanitizeHeardAbout(undefined), null);
  assert.equal(heardAboutLabel("google"), "Google search");
  assert.equal(heardAboutLabel(null), "");
});

test("sanitizeDetail collapses whitespace, strips control chars, caps length", () => {
  assert.equal(sanitizeDetail("  Joe's\n\tAuto  "), "Joe's Auto");
  assert.equal(sanitizeDetail("a\u0000b"), "a b");
  assert.equal(sanitizeDetail("x".repeat(500)).length, 120);
});

test("normalizeReferralCode uppercases and rejects junk", () => {
  assert.equal(normalizeReferralCode("drive-n7k3q"), "DRIVEN7K3Q");
  assert.equal(normalizeReferralCode("ab"), null);
  assert.equal(normalizeReferralCode(""), null);
  assert.equal(normalizeReferralCode("x".repeat(30)), null);
});

test("generateReferralCode uses the business name and a 4-char suffix", () => {
  let i = 0;
  const seq = [0, 0.5, 0.99, 0.2];
  const code = generateReferralCode("Drive Nation Auto", () => seq[i++ % 4]);
  assert.match(code, /^DRIVEN[A-Z2-9]{4}$/);
  assert.equal(normalizeReferralCode(code), code);
  assert.match(generateReferralCode("123 !!"), /^SHOP[A-Z2-9]{4}$/);
  // Ambiguous characters never appear in the random part.
  for (let n = 0; n < 200; n++) {
    assert.doesNotMatch(generateReferralCode("x").slice(1), /[01OIL]/);
  }
});

test("referralLink builds a signup URL", () => {
  assert.equal(
    referralLink("https://vultrix.net/", "DRIVEN7K3Q"),
    "https://vultrix.net/signup?ref=DRIVEN7K3Q",
  );
});

test("sanitizeUtm keeps safe tag characters and drops empty tags", () => {
  assert.deepEqual(
    sanitizeUtm({ source: "Reddit", medium: "community", campaign: "founder post!" }),
    { source: "reddit", medium: "community", campaign: "founderpost" },
  );
  assert.equal(sanitizeUtm({}), null);
  assert.equal(
    formatUtm({ source: "seo", medium: "organic", campaign: "" }),
    "seo / organic",
  );
  assert.equal(formatUtm(null), "");
});

test("referralEarned only for billed, active subscriptions", () => {
  assert.equal(referralEarned({ subscriptionStatus: "active", billingExempt: false }), true);
  assert.equal(referralEarned({ subscriptionStatus: "trialing", billingExempt: false }), false);
  assert.equal(referralEarned({ subscriptionStatus: "active", billingExempt: true }), false);
  assert.equal(referralEarned({ subscriptionStatus: null, billingExempt: false }), false);
});
