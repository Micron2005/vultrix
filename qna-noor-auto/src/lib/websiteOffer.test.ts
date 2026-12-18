import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatUsd,
  freeSlotsLeft,
  parseWebsiteOrder,
  promoSlotHolding,
  WEBSITE_PRICE_CENTS,
} from "./websiteOffer";

const base = {
  plan: "PAID",
  shopName: "Joe's Garage",
  contactName: "Joe",
  email: "Joe@Example.com ",
  phone: "(540) 555-0100",
  acceptTerms: true,
};

test("valid paid order parses and normalizes email", () => {
  const r = parseWebsiteOrder(base);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.data.email, "joe@example.com");
    assert.equal(r.data.services, "");
  }
});

test("terms must be accepted", () => {
  const r = parseWebsiteOrder({ ...base, acceptTerms: false });
  assert.equal(r.ok, false);
});

test("short phone is rejected", () => {
  const r = parseWebsiteOrder({ ...base, phone: "555-0100" });
  assert.equal(r.ok, false);
});

test("promo needs the promotion terms too", () => {
  assert.equal(parseWebsiteOrder({ ...base, plan: "PROMO" }).ok, false);
  assert.equal(
    parseWebsiteOrder({ ...base, plan: "PROMO", acceptPromo: true }).ok,
    true,
  );
});

test("photos link must be https", () => {
  assert.equal(
    parseWebsiteOrder({ ...base, photosLink: "javascript:alert(1)" }).ok,
    false,
  );
  assert.equal(
    parseWebsiteOrder({ ...base, photosLink: "https://photos.app.goo.gl/x" }).ok,
    true,
  );
});

test("free slots never go negative", () => {
  assert.equal(freeSlotsLeft(0), 5);
  assert.equal(freeSlotsLeft(5), 0);
  assert.equal(freeSlotsLeft(9), 0);
});

test("only approved promos hold a slot", () => {
  assert.equal(promoSlotHolding("NEW"), false);
  assert.equal(promoSlotHolding("BUILDING"), true);
  assert.equal(promoSlotHolding("LIVE"), true);
  assert.equal(promoSlotHolding("DECLINED"), false);
  assert.equal(promoSlotHolding("CANCELED"), false);
});

test("price formats as $350", () => {
  assert.equal(formatUsd(WEBSITE_PRICE_CENTS), "$350");
  assert.equal(formatUsd(1050), "$10.50");
});
