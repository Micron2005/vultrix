import assert from "node:assert/strict";
import test from "node:test";
import { analyticsAllowed, gaMeasurementId, googleSiteVerification, isAnalyticsPath } from "./siteAnalytics";

test("GA id is only accepted in G- form", () => {
  assert.equal(gaMeasurementId(undefined), null);
  assert.equal(gaMeasurementId(""), null);
  assert.equal(gaMeasurementId(" g-abc123xyz "), "G-ABC123XYZ");
  assert.equal(gaMeasurementId("UA-1234-1"), null);
  assert.equal(gaMeasurementId("G-ABC\"><script>"), null);
});

test("site verification token rejects junk", () => {
  assert.equal(googleSiteVerification(undefined), undefined);
  assert.equal(googleSiteVerification("abcDEF123_-xyz"), "abcDEF123_-xyz");
  assert.equal(googleSiteVerification("bad token\"/>"), undefined);
});

test("analytics loads on marketing pages, never on token links", () => {
  for (const path of ["/", "/home", "/signup", "/for/identifix-alternative"]) {
    assert.equal(isAnalyticsPath(path), true, path);
  }
  for (const path of ["/p/abc123", "/e/abc", "/b/abc", "/a/x", "/q/x", "/i/x", "/unsubscribe", "/reset-password", "/login", "/for/x/y", ""]) {
    assert.equal(isAnalyticsPath(path), false, path);
  }
});

test("analytics stays off for privacy signals and opt-out", () => {
  assert.equal(analyticsAllowed({}), true);
  assert.equal(analyticsAllowed({ choice: "ok" }), true);
  assert.equal(analyticsAllowed({ choice: "off" }), false);
  assert.equal(analyticsAllowed({ globalPrivacyControl: true, choice: "ok" }), false);
  assert.equal(analyticsAllowed({ doNotTrack: "1" }), false);
});
