import { test } from "node:test";
import assert from "node:assert/strict";
import {
  callWindow,
  csvCell,
  googleFileId,
  mapSheetStatus,
  needsNationalDncCheck,
  parseCallListCsv,
  parseDoNotCallCsv,
  phoneKey,
  planImport,
} from "./salesCalls";

const SHEET = [
  "#,Priority,Shop,City,State,Street address,Phone,Old website,Site check,Time zone,DNC checked (date),On National DNC?,Status,Call date,Spoke with,Interested in,Follow-up date,Notes",
  '1,1 - No website,Barber\'s Auto Service,Alexandria,VA,4368 King St,(703) 931-1144,,none,,,,,,,,,',
  '2,1 - No website,E & S Automotive,Alexandria,va,,+1-703-256-9282,,none,,,,Left voicemail,12/22/2026,,,12/29/2026,Ask for Sam',
  '3,2,Dupe Phone,X,VA,,703.256.9282,,,,,,,,,,,',
  '4,2,No Phone,X,VA,,,,,,,,,,,,,',
  '5,2,Opted Out,Y,TX,,(512) 555-0100,,,,,Yes,,,,,,',
  '6,2,Checked,Y,TX,,(512) 555-0101,,,,12/20/2026,No,,,,,,',
].join("\n");

test("phoneKey keeps the last 10 digits", () => {
  assert.equal(phoneKey("+1 (703) 931-1144"), "7039311144");
  assert.equal(phoneKey("931-1144"), "");
});

test("parseCallListCsv reads the Google Sheet layout", () => {
  const { rows, skipped } = parseCallListCsv(SHEET);
  assert.equal(rows.length, 4);
  assert.equal(rows[3].nationalDncCheckedAt?.toISOString().slice(0, 10), "2026-12-20");
  assert.equal(rows[3].doNotCall, false);
  assert.equal(skipped, 2);
  assert.equal(rows[0].shopName, "Barber's Auto Service");
  assert.equal(rows[0].status, null);
  assert.equal(rows[1].state, "VA");
  assert.equal(rows[1].status, "VOICEMAIL");
  assert.equal(rows[1].notes, "Ask for Sam");
  assert.equal(rows[1].followUpAt?.toISOString().slice(0, 10), "2026-12-29");
  assert.equal(rows[2].doNotCall, true);
  assert.equal(rows[2].status, "DO_NOT_CALL");
});

test("parseCallListCsv reports a missing phone column", () => {
  assert.ok(parseCallListCsv("a,b\n1,2").error);
});

test("mapSheetStatus", () => {
  assert.equal(mapSheetStatus("Not called"), null);
  assert.equal(mapSheetStatus("not interested"), "NOT_INTERESTED");
  assert.equal(mapSheetStatus("Interested - website"), "INTERESTED");
  assert.equal(mapSheetStatus("Asked not to call / DNC"), "DO_NOT_CALL");
  assert.equal(mapSheetStatus("No answer"), "NO_ANSWER");
  assert.equal(mapSheetStatus("call back Friday"), "CALLBACK");
});

test("parseDoNotCallCsv", () => {
  const csv = "Date of request,Shop,Phone,Who asked\n12/22/2026,A,(703) 931-1144,Owner\n,,,";
  assert.deepEqual(parseDoNotCallCsv(csv), ["7039311144"]);
});

test("planImport never overwrites app call logs and never clears DNC", () => {
  const { rows } = parseCallListCsv(SHEET);
  const now = new Date("2026-12-22T12:00:00Z");
  const plan = planImport(
    rows,
    [
      { id: "a", phoneKey: "7039311144", callCount: 2, doNotCall: true, notes: "" },
      { id: "b", phoneKey: "7032569282", callCount: 0, doNotCall: false, notes: "old" },
      { id: "c", phoneKey: "2025550199", callCount: 1, doNotCall: false, notes: "" },
    ],
    ["2025550199"],
    now,
  );
  assert.equal(plan.creates.length, 2);
  assert.equal(plan.creates[0].doNotCall, true);
  const a = plan.updates.find((u) => u.id === "a")!;
  assert.equal(a.data.status, undefined);
  assert.equal(a.data.doNotCall, undefined);
  const b = plan.updates.find((u) => u.id === "b")!;
  assert.equal(b.data.status, "VOICEMAIL");
  assert.equal(b.data.notes, "old\nAsk for Sam");
  const c = plan.updates.find((u) => u.id === "c")!;
  assert.equal(c.data.doNotCall, true);
  assert.equal(c.data.status, "DO_NOT_CALL");
});

test("callWindow uses the shop's time zone, 9am to 8pm", () => {
  const at = (iso: string, state: string) => callWindow(state, new Date(iso)).ok;
  // 14:00 UTC = 9:00 in Virginia (EST), 6:00 in California.
  assert.equal(at("2026-12-22T14:00:00Z", "VA"), true);
  assert.equal(at("2026-12-22T14:00:00Z", "CA"), false);
  assert.equal(at("2026-12-22T13:59:00Z", "VA"), false);
  // 01:00 UTC = 20:00 EST, closed.
  assert.equal(at("2026-12-23T00:59:00Z", "VA"), true);
  assert.equal(at("2026-12-23T01:00:00Z", "VA"), false);
  assert.equal(callWindow("ZZ").ok, null);
});

test("googleFileId only accepts docs.google.com links", () => {
  const id = "1BC6JgFIIkt2grfyyj8OjeJQpfxgkuyqPwhptOYhTkiI";
  assert.equal(googleFileId(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=0`, "spreadsheets"), id);
  assert.equal(googleFileId(`https://evil.com/spreadsheets/d/${id}`, "spreadsheets"), null);
  assert.equal(googleFileId(`https://docs.google.com/document/d/${id}`, "spreadsheets"), null);
});

test("csvCell quotes and blocks formulas", () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
});

test("needsNationalDncCheck expires after 31 days", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  assert.equal(needsNationalDncCheck(null, now), true);
  assert.equal(needsNationalDncCheck(new Date("2026-12-01T12:00:00Z"), now), false);
  assert.equal(needsNationalDncCheck(new Date("2026-11-20T12:00:00Z"), now), true);
});
