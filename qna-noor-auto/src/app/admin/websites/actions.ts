"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSuperadmin } from "@/lib/session";
import { WEBSITE_STATUSES } from "@/lib/websiteOffer";

/** Move a website order along (BUILDING, LIVE, ...) and keep private notes. */
export async function updateWebsiteOrder(formData: FormData) {
  await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const adminNotes = String(formData.get("adminNotes") ?? "").slice(0, 4000);
  if (!(WEBSITE_STATUSES as readonly string[]).includes(status)) {
    redirect("/admin/websites?error=status");
  }
  const order = await db.websiteOrder.findUnique({ where: { id } });
  if (!order) redirect("/admin/websites?error=missing");
  await db.websiteOrder.update({ where: { id }, data: { status, adminNotes } });
  revalidatePath("/admin/websites");
  redirect("/admin/websites?saved=1");
}
