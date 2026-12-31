import { test } from "node:test";
import assert from "node:assert/strict";
import { allocateOldestFirst, type AllocatableInvoice } from "./bulkPaymentAllocation";

const invoice = (
  roNumber: number,
  balance: number,
  date: string,
): AllocatableInvoice => ({
  roId: `ro-${roNumber}`,
  roNumber,
  vehicle: "Car",
  balance,
  date,
});

const summary = (amount: number, invoices: AllocatableInvoice[]) =>
  allocateOldestFirst(invoices, amount).map((a) => [a.roNumber, a.applied]);

test("pays the oldest invoices first, not the combination closest to the amount", () => {
  const invoices = [
    invoice(3, 500, "2026-12-01"),
    invoice(1, 300, "2026-10-01"),
    invoice(2, 250, "2026-11-01"),
  ];
  // The old logic would have picked #3 alone because it equals $500 exactly.
  assert.deepEqual(summary(500, invoices), [
    [1, 300],
    [2, 200],
  ]);
});

test("puts the leftover on the next oldest invoice as a partial payment", () => {
  const invoices = [invoice(1, 100, "2026-01-01"), invoice(2, 100, "2026-02-01")];
  assert.deepEqual(summary(150, invoices), [
    [1, 100],
    [2, 50],
  ]);
});

test("stops at the total owed when the payment is larger", () => {
  const invoices = [invoice(1, 40.25, "2026-01-01"), invoice(2, 10.1, "2026-02-01")];
  assert.deepEqual(summary(1000, invoices), [
    [1, 40.25],
    [2, 10.1],
  ]);
});

test("breaks date ties by RO number", () => {
  const invoices = [invoice(9, 50, "2026-03-01"), invoice(4, 50, "2026-03-01")];
  assert.deepEqual(summary(60, invoices), [
    [4, 50],
    [9, 10],
  ]);
});

test("handles cents without floating point drift", () => {
  const invoices = [
    invoice(1, 0.1, "2026-01-01"),
    invoice(2, 0.2, "2026-01-02"),
    invoice(3, 0.3, "2026-01-03"),
  ];
  assert.deepEqual(summary(0.35, invoices), [
    [1, 0.1],
    [2, 0.2],
    [3, 0.05],
  ]);
});

test("returns nothing for zero or negative amounts", () => {
  const invoices = [invoice(1, 100, "2026-01-01")];
  assert.deepEqual(summary(0, invoices), []);
  assert.deepEqual(summary(-5, invoices), []);
});
