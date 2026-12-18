"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSuperadmin } from "@/lib/session";
import {
  promoSlotHolding,
  SLOT_HOLDING_STATUSES,
  WEBSITE_FREE_SLOTS,
  WEBSITE_STATUSES,
} from "@/lib/websiteOffer";

/**
 * Save an order's private notes, and change its status only when the admin
 * picked a different one. The status change is conditional on the status the
 * page showed, so a payment the webhook recorded meanwhile isn't overwritten.
 * Approving a free (PROMO) request into a slot-holding status re-checks the
 * cap inside a serializable transaction.
 */
export async function updateWebsiteOrder(formData: FormData) {
  await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const shownStatus = String(formData.get("shownStatus") ?? "");
  const adminNotes = String(formData.get("adminNotes") ?? "").slice(0, 4000);
  if (!(WEBSITE_STATUSES as readonly string[]).includes(status)) {
    redirect("/admin/websites?error=status");
  }
  const order = await db.websiteOrder.findUnique({ where: { id } });
  if (!order) redirect("/admin/websites?error=missing");

  await db.websiteOrder.update({ where: { id }, data: { adminNotes } });

  if (status !== shownStatus) {
    const result = await db.$transaction(
      async (tx) => {
        if (
          order.plan === "PROMO" &&
          promoSlotHolding(status) &&
          !promoSlotHolding(shownStatus)
        ) {
          const taken = await tx.websiteOrder.count({
            where: { plan: "PROMO", status: { in: SLOT_HOLDING_STATUSES } },
          });
          if (taken >= WEBSITE_FREE_SLOTS) return "full" as const;
        }
        const changed = await tx.websiteOrder.updateMany({
          where: { id, status: shownStatus },
          data: { status },
        });
        return changed.count === 1 ? ("ok" as const) : ("stale" as const);
      },
      { isolationLevel: "Serializable" },
    );
    if (result !== "ok") redirect(`/admin/websites?error=${result}`);
  }

  revalidatePath("/admin/websites");
  redirect("/admin/websites?saved=1");
}
