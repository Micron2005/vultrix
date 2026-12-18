import assert from "node:assert/strict";
import test from "node:test";
import { GENERAL_PRICE_USD, PERSONAL_BASIC_PRICE_USD, PRICE_USD, TRIAL_DAYS } from "./billing";
import {
  VOICE_AGENT_DEFAULT_ID,
  spokenDollars,
  spokenEmail,
  voiceAgentId,
  voiceSystemPrompt,
} from "./voiceAgent";

test("widget is on by default with the Vultrix agent", () => {
  assert.equal(voiceAgentId({}), VOICE_AGENT_DEFAULT_ID);
});

test("widget can be turned off", () => {
  for (const v of ["0", "off", "false", " OFF "]) {
    assert.equal(voiceAgentId({ NEXT_PUBLIC_VOICE_AGENT: v }), null, v);
  }
  assert.equal(voiceAgentId({ NEXT_PUBLIC_VOICE_AGENT: "1" }), VOICE_AGENT_DEFAULT_ID);
});

test("agent id can be overridden, and a malformed one turns the widget off", () => {
  const other = "agent_0123456789abcdefghijklmn";
  assert.equal(voiceAgentId({ NEXT_PUBLIC_ELEVENLABS_AGENT_ID: ` ${other} ` }), other);
  assert.equal(voiceAgentId({ NEXT_PUBLIC_ELEVENLABS_AGENT_ID: "" }), VOICE_AGENT_DEFAULT_ID);
  for (const bad of ['agent_x"><script>', "not-an-agent", "agent_SHORT"]) {
    assert.equal(voiceAgentId({ NEXT_PUBLIC_ELEVENLABS_AGENT_ID: bad }), null, bad);
  }
});

test("spoken helpers", () => {
  assert.equal(spokenDollars(35), "thirty-five dollars");
  assert.equal(spokenDollars(25), "twenty-five dollars");
  assert.equal(spokenDollars(15), "fifteen dollars");
  assert.equal(spokenDollars(37), "37 dollars");
  assert.equal(spokenEmail("support@vultrix.net"), "support at vultrix dot net");
});

const prompt = voiceSystemPrompt({
  brand: "Vultrix",
  trialDays: TRIAL_DAYS,
  autoPrice: PRICE_USD,
  businessPrice: GENERAL_PRICE_USD,
  personalPrice: PERSONAL_BASIC_PRICE_USD,
  personalInvoicesAddon: GENERAL_PRICE_USD - PERSONAL_BASIC_PRICE_USD,
  supportEmail: "support@vultrix.net",
});

test("prompt carries the current prices and the free month", () => {
  assert.equal(PRICE_USD, 35);
  assert.equal(GENERAL_PRICE_USD, 25);
  assert.equal(PERSONAL_BASIC_PRICE_USD, 15);
  assert.match(prompt, /Auto Repair Shop: thirty-five dollars a month/);
  assert.match(prompt, /Business: twenty-five dollars a month/);
  assert.match(prompt, /Personal: fifteen dollars a month/);
  assert.match(prompt, /ten dollars a month add-on/);
  assert.match(prompt, /free first month, a 30-day free trial/);
  assert.match(prompt, /vultrix dot net slash signup/);
  assert.match(prompt, /support at vultrix dot net/);
});

test("prompt has no tiers or claims the owner ruled out", () => {
  assert.doesNotMatch(prompt, /\$99|ninety-nine|\bPro\b|starter/i);
  assert.doesNotMatch(prompt, /\$\d/, "prices are spoken as words, not $ amounts");
});

test("prompt keeps the Identifix guardrails", () => {
  assert.match(prompt, /Never state Identifix's or any competitor's prices, features, quality or problems/);
  assert.match(prompt, /not an OEM repair-procedure or wiring-diagram database/);
  assert.match(prompt, /importer for Identifix Shop Management's CSV export/);
  assert.match(prompt, /never as claims about any named product/);
});

test("prompt leads with tickets, approvals and getting paid", () => {
  const tickets = prompt.indexOf("1. Tickets go fast.");
  const approvals = prompt.indexOf("2. Approvals without phone tag.");
  const paid = prompt.indexOf("3. Getting paid on time.");
  assert.ok(tickets > 0 && approvals > tickets && paid > approvals);
});

test("prompt is inbound-only and honest about being an AI", () => {
  assert.match(prompt, /You are an AI, and if anyone asks, say so plainly/);
  assert.match(prompt, /Do not promise that anyone will call them/);
  assert.match(prompt, /Do not collect card numbers, passwords/);
  assert.match(prompt, /No false urgency/);
});

test("prompt never claims customers and is honest about wiring diagrams", () => {
  assert.match(prompt, /Never claim other customers, a number of shops, results, reviews or testimonials/);
  assert.match(prompt, /switched over from Identifix months ago and runs on Vultrix every day/);
  assert.match(prompt, /That family shop is the only shop you may mention/);
  assert.match(prompt, /Wiring diagrams and OEM repair procedures are not included, because that data is licensed/);
  assert.match(prompt, /their family's independent auto repair shop/);
  assert.match(prompt, /Any auto business fits the Auto Repair Shop plan/);
});
