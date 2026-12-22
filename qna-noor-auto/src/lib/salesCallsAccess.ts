import { notFound } from "next/navigation";
import { requireUser, type CurrentUser } from "@/lib/session";

export type SalesCaller = CurrentUser & { orgId: string; canManage: boolean };

/**
 * The signed-in user of an account with the sales calling workspace on.
 * Anyone else gets a 404, so the call list never shows outside that account.
 * canManage = owner or manager (import, edit the script, clear do-not-call).
 */
export async function requireSalesCaller(): Promise<SalesCaller> {
  const user = await requireUser();
  if (!user.orgId || !user.salesCallsEnabled) notFound();
  return {
    ...user,
    orgId: user.orgId,
    canManage: user.role === "OWNER" || user.role === "ADMIN",
  };
}

export async function requireSalesManager(): Promise<SalesCaller> {
  const caller = await requireSalesCaller();
  if (!caller.canManage) notFound();
  return caller;
}
