"use server";

import { redirect } from "next/navigation";
import { confirmLeadOptIn } from "@/lib/leadFollowup";
import { verifyLeadConfirmToken } from "@/lib/leadNurture";

export async function confirmEmailOptIn(formData: FormData): Promise<void> {
  const leadId = String(formData.get("l") ?? "");
  const token = String(formData.get("t") ?? "");
  if (!leadId || !verifyLeadConfirmToken(leadId, token)) redirect("/confirm-email?error=invalid");
  const result = await confirmLeadOptIn(leadId);
  if (result === "missing") redirect("/confirm-email?error=invalid");
  redirect(`/confirm-email?done=${result}`);
}
