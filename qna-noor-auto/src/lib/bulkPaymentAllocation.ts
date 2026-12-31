/**
 * Splits one bulk payment across a customer's open invoices, oldest first.
 *
 * Invoices are paid in full in the order their tickets were opened (ties go
 * to the lower RO number). The opened date is used rather than the invoice
 * date because a bulk payment can stamp an invoice date on a completed
 * ticket, which would otherwise push a still-unpaid ticket back in line.
 * When the money runs out partway through an invoice, the rest is applied to
 * that invoice as a partial payment and nothing goes to newer ones.
 */

export type AllocatableInvoice = {
  roId: string;
  roNumber: number;
  vehicle: string;
  balance: number;
  /** ISO date the ticket was opened; decides which invoice is oldest. */
  date: string;
};

export type Allocation = {
  roId: string;
  roNumber: number;
  vehicle: string;
  balance: number;
  applied: number;
};

const toCents = (value: number) => Math.round(value * 100);

const byOldest = (a: AllocatableInvoice, b: AllocatableInvoice) => {
  const timeA = Date.parse(a.date);
  const timeB = Date.parse(b.date);
  const safeA = Number.isNaN(timeA) ? Number.POSITIVE_INFINITY : timeA;
  const safeB = Number.isNaN(timeB) ? Number.POSITIVE_INFINITY : timeB;
  if (safeA !== safeB) return safeA - safeB;
  return a.roNumber - b.roNumber;
};

export const allocateOldestFirst = (
  invoices: AllocatableInvoice[],
  amount: number,
): Allocation[] => {
  let remainingCents = toCents(amount);
  if (!(remainingCents > 0) || invoices.length === 0) return [];

  const allocations: Allocation[] = [];
  for (const invoice of [...invoices].sort(byOldest)) {
    if (remainingCents <= 0) break;
    const balanceCents = toCents(invoice.balance);
    if (balanceCents <= 0) continue;
    const appliedCents = Math.min(remainingCents, balanceCents);
    allocations.push({
      roId: invoice.roId,
      roNumber: invoice.roNumber,
      vehicle: invoice.vehicle,
      balance: invoice.balance,
      applied: appliedCents / 100,
    });
    remainingCents -= appliedCents;
  }
  return allocations;
};
