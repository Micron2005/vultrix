import assert from "node:assert/strict";
import test from "node:test";
import { gaMeasurementId, googleSiteVerification } from "./siteAnalytics";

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
