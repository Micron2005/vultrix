import assert from "node:assert/strict";
import test from "node:test";
import {
  autoReplyEmail,
  leadConfirmToken,
  leadFollowupEnabled,
  leadUnsubscribeToken,
  listUnsubscribeHeaders,
  marketingPostalAddress,
  NURTURE_SCHEDULE_DAYS,
  NURTURE_STEP_COUNT,
  nurtureDecision,
  nurtureEmail,
  verifyLeadConfirmToken,
  verifyLeadUnsubscribeToken,
  type NurtureLead,
} from "./leadNurture";

const created = new Date("2026-12-01T12:00:00Z");
const day = (n: number) => new Date(created.getTime() + n * 86_400_000);
const lead = (over: Partial<NurtureLead> = {}): NurtureLead => ({
  id: "lead_1",
  email: "Pat@Example.com",
  status: "new",
  marketingOptIn: true,
  unsubscribedAt: null,
  nurtureStep: 0,
  createdAt: created,
  ...over,
});
const none = new Set<string>();
const ctx = { name: "Pat <b>Lee</b>", base: "https://vultrix.net", trialDays: 60, fromPrice: 15, supportEmail: "support@vultrix.net" };

test("follow-up is off unless the flag is set", () => {
  assert.equal(leadFollowupEnabled({}), false);
  assert.equal(leadFollowupEnabled({ LEAD_FOLLOWUP_ENABLED: "0" }), false);
  assert.equal(leadFollowupEnabled({ LEAD_FOLLOWUP_ENABLED: "1" }), true);
  assert.equal(marketingPostalAddress({ MARKETING_POSTAL_ADDRESS: "  " }), null);
});

test("nurture only goes to opted-in, subscribed, open leads who haven't signed up", () => {
  const now = day(30);
  assert.deepEqual(nurtureDecision(lead({ marketingOptIn: false }), now, none), { send: false, reason: "not_opted_in" });
  assert.deepEqual(nurtureDecision(lead({ unsubscribedAt: day(2) }), now, none), { send: false, reason: "unsubscribed" });
  assert.deepEqual(nurtureDecision(lead({ status: "won" }), now, none), { send: false, reason: "closed" });
  assert.deepEqual(nurtureDecision(lead(), now, new Set(["pat@example.com"])), { send: false, reason: "signed_up" });
  assert.deepEqual(nurtureDecision(lead({ nurtureStep: NURTURE_STEP_COUNT }), now, none), { send: false, reason: "finished" });
});

test("nurture steps follow the schedule", () => {
  assert.equal(NURTURE_SCHEDULE_DAYS.length, NURTURE_STEP_COUNT);
  assert.deepEqual(nurtureDecision(lead(), day(0.5), none), { send: false, reason: "not_due" });
  assert.deepEqual(nurtureDecision(lead(), day(1), none), { send: true, step: 0 });
  assert.deepEqual(nurtureDecision(lead({ nurtureStep: 1 }), day(3), none), { send: false, reason: "not_due" });
  assert.deepEqual(nurtureDecision(lead({ nurtureStep: 1 }), day(4), none), { send: true, step: 1 });
});

test("unsubscribe tokens verify and need a secret", () => {
  const env = { INTAKE_SIGNING_SECRET: "s3cret" };
  const token = leadUnsubscribeToken("lead_1", env);
  assert.ok(token);
  assert.equal(verifyLeadUnsubscribeToken("lead_1", token!, env), true);
  assert.equal(verifyLeadUnsubscribeToken("lead_2", token!, env), false);
  assert.equal(leadUnsubscribeToken("lead_1", {}), null);
});

test("nurture emails carry unsubscribe link and postal address, and escape names", () => {
  for (let step = 0; step < NURTURE_STEP_COUNT; step++) {
    const email = nurtureEmail(step, ctx, "", "https://vultrix.net/unsubscribe?l=1&t=x", "1 Main St, Town, ST 00000");
    assert.ok(email);
    assert.match(email!.html, /Unsubscribe/);
    assert.match(email!.html, /1 Main St/);
    assert.doesNotMatch(email!.html, /<b>Lee/);
  }
  assert.equal(nurtureEmail(NURTURE_STEP_COUNT, ctx, "", "u", "a"), null);
  const headers = listUnsubscribeHeaders({ page: "p", oneClick: "https://x/api/unsubscribe?l=1" }, "support@vultrix.net");
  assert.equal(headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
});

test("auto-reply greets by first name, escaped, and adds confirm link only when asked", () => {
  const email = autoReplyEmail(ctx, "");
  assert.match(email.html, /Thanks, Pat,/);
  assert.match(email.html, /\/demo\?utm_source=email/);
  assert.doesNotMatch(email.html, /Confirm that here/);
  assert.match(autoReplyEmail(ctx, "", "https://vultrix.net/confirm-email?l=1&t=x").html, /Confirm that here/);
});

test("confirm and unsubscribe tokens are not interchangeable", () => {
  const env = { INTAKE_SIGNING_SECRET: "s3cret" };
  const unsub = leadUnsubscribeToken("lead_1", env)!;
  const confirm = leadConfirmToken("lead_1", env)!;
  assert.notEqual(unsub, confirm);
  assert.equal(verifyLeadConfirmToken("lead_1", confirm, env), true);
  assert.equal(verifyLeadConfirmToken("lead_1", unsub, env), false);
});
