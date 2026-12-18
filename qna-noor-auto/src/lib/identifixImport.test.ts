import assert from "node:assert/strict";
import test from "node:test";
import { invoiceToRoLines, parseInvoices } from "./identifixImport";
import { computeTotals } from "./totals";

// Synthetic invoice in Identifix's C.csv layout (no real customer data).
const SAMPLE = [
  "Invoice:,000123,,,,,",
  "Date:,3/14/2026,,,,,",
  "Customer:,TEST CUSTOMER,,,,,",
  "Phone:,5550001111,,,,,",
  "Vin:,1HGCM82633A000000,,,,,",
  'Vehicle:,"2003 Honda Accord EX 2.4L, L4",,,,,',
  "License:,TEST123,,,,,",
  "Odometer:,120000,,,,,",
  "Customer Notes:,,,,,,",
  "Technician(s):,Tech One,,,,,",
  ",,,,,,",
  "Number,Type,Part#/Op Code/Tax Option,Description,Quantity,Unit Price,Total Cost",
  "1,Labor,,REPLACE FRONT PADS,1.5,$100.00,$150.00",
  "2,Part,BP-1,FRONT PADS,1,$60.00,$60.00",
  "3,Labor,,DIAGNOSTIC (FLAT RATE),0,$0.00,$130.00",
  "4,Fee,,TIRE DISPOSAL,1,$20.00,$20.00",
  'Note: ,"NEEDS REAR BRAKES, WIPERS",,,,,',
  ",,,,,Job Total: ,$360.00",
  ",,,,,Total Jobs Cost: ,$360.00",
  ",,,,,Parts,$60.00",
  ",,,,,Labor,$280.00",
  ",,,,,Fees,$20.00",
  ",,,,,Shop Supplies & Hazardous Materials,$15.00",
  ",,,,,Discount,$0.00",
  ",,,,,Tax,$11.88",
  ",,,,,Grand Total,$386.88",
  ",,,,,Payment(s):,$386.88",
  ",,,,,Balance Due,$0.00",
  "",
].join("\n");

test("Note rows are notes, not billable lines", () => {
  const [inv] = parseInvoices(SAMPLE).invoices;
  assert.deepEqual(inv.lineNotes, ["NEEDS REAR BRAKES, WIPERS"]);
  assert.equal(inv.jobs[0].lines.length, 4);
});

test("imported RO lines reproduce the Identifix grand total", () => {
  const [inv] = parseInvoices(SAMPLE).invoices;
  const lines = invoiceToRoLines(inv);
  assert.equal(lines.labor.length, 2);
  assert.equal(lines.parts.length, 1);
  // flat-rate labor keeps its $130
  assert.equal(lines.labor[1].hours * lines.labor[1].rate, 130);
  // fee line + shop supplies become fee lines, not parts
  assert.deepEqual(lines.fees.map((f) => f.amount), [20, 15]);
  const t = computeTotals({
    laborLines: lines.labor,
    partLines: lines.parts,
    feeLines: lines.fees,
    taxRate: lines.taxRate,
    discount: lines.discount,
  });
  assert.ok(Math.abs(t.tax - 11.88) < 0.005, `tax ${t.tax}`);
  assert.ok(Math.abs(t.total - inv.totals.grandTotal) < 0.005, `total ${t.total}`);
});

test("tax with no labor/parts base is kept as a fee", () => {
  const [inv] = parseInvoices(SAMPLE).invoices;
  inv.jobs = [{ lines: [{ type: "Fee", description: "STORAGE", quantity: 1, unitPrice: 50, total: 50 }], jobTotal: 50 }];
  inv.totals = { ...inv.totals, shopSupplies: 0, tax: 3, grandTotal: 53 };
  const lines = invoiceToRoLines(inv);
  const t = computeTotals({ laborLines: lines.labor, partLines: lines.parts, feeLines: lines.fees, taxRate: lines.taxRate, discount: lines.discount });
  assert.ok(Math.abs(t.total - 53) < 0.005);
});

test("discount lines in parentheses reduce the total instead of adding to it", () => {
  const withDiscount = SAMPLE.replace(
    'Note: ,',
    "5,Discount,,LOYALTY DISCOUNT,1,$50.00,(50.0)\nNote: ,",
  )
    .replace(",,,,,Discount,$0.00", ",,,,,Discount,(50)")
    .replace(",,,,,Tax,$11.88", ",,,,,Tax,$8.88")
    .replace(",,,,,Grand Total,$386.88", ",,,,,Grand Total,$333.88");
  const [inv] = parseInvoices(withDiscount).invoices;
  const lines = invoiceToRoLines(inv);
  assert.equal(lines.discount, 50);
  assert.equal(lines.parts.length, 1);
  const t = computeTotals({ laborLines: lines.labor, partLines: lines.parts, feeLines: lines.fees, taxRate: lines.taxRate, discount: lines.discount });
  assert.ok(Math.abs(t.total - 333.88) < 0.005, `total ${t.total}`);
});
