import assert from "node:assert/strict";
import test from "node:test";
import { assistantReply, hasWords } from "./assistantReplies";

const cfg = {
  brand: "Vultrix",
  pricing: { auto: 35, business: 25, personalBase: 15, invoicesAddon: 10 },
  trialDays: 30,
  shopName: "QNA / Noor Auto Repair",
  shopUrl: "",
};
const reply = (q: string) => assistantReply(q, cfg);

test("matches whole words, not pieces of words", () => {
  assert.equal(hasWords("I run a repair shop", "rep"), false);
  assert.equal(hasWords("can I talk to a sales rep?", "rep"), true);
  assert.equal(hasWords("Is it $35?", "$"), true);
  assert.equal(hasWords("Do you do RO's", "ro"), true);
});

test("a repair shop asking the price gets the price, not a handoff", () => {
  const r = reply("How much is it for an auto repair shop?");
  assert.notEqual(r.action, "capture");
  assert.match(r.text, /Auto Repair Shop is \$35\/mo/);
  assert.match(r.text, /card is required to sign up, but nothing is charged until the trial ends/);
});

test("trial answers say a card is required but not charged during the trial", () => {
  for (const q of ["Do I need a credit card?", "Is there a free trial?", "Can I try it"]) {
    const r = reply(q);
    assert.match(r.text, /30-day free trial/, q);
    assert.match(r.text, /credit card is required to sign up, but nothing is charged until the trial ends/i, q);
  }
});

test("asking for a person opens the contact form", () => {
  for (const q of ["Talk to a human", "can someone call me", "I want a callback", "Can you connect me with someone?"]) {
    assert.equal(reply(q).action, "capture", q);
  }
});

test("every quick-reply button gets a real answer", () => {
  for (const q of ["Pricing", "Free trial", "Live demo", "How it works", "Features", "AI assistant", "Sign up help"]) {
    assert.notEqual(reply(q).action, "offer", q);
  }
});

test("Identifix and wiring questions stay factual", () => {
  const sw = reply("We use Identifix, can I switch?");
  assert.match(sw.text, /importer for Identifix Shop Management's CSV export/);
  assert.doesNotMatch(sw.text, /better than|slow|expensive/i);
  assert.match(reply("Do you have wiring diagrams?").text, /aren't included today/);
});

test("never claims customers, reviews or a callback time", () => {
  const all = [
    "hi", "pricing", "who uses it", "founder", "features", "demo", "invoices", "parts", "talk to a human",
    "reports", "reminders", "phone", "stripe", "ai", "random question about taxes",
  ].map((q) => reply(q).text).join(" ");
  assert.doesNotMatch(all, /\d+\s*(shops|customers|users)\b|reviews|testimonial|same day|texting/i);
});

test("questions about the shop's own customers get product answers", () => {
  const call = reply("Can my customers call me from the estimate?");
  assert.notEqual(call.action, "capture");
  const pay = reply("Can customers pay by credit card?");
  assert.match(pay.text, /card payment through Stripe/);
  assert.doesNotMatch(pay.text, /free trial/);
});
