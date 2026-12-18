import { verifyUnsubscribeToken } from "@/lib/announcements";
import { db } from "@/lib/db";
import { unsubscribeLeadEmail } from "@/lib/leadFollowup";
import { verifyLeadUnsubscribeToken } from "@/lib/leadNurture";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const leadId = url.searchParams.get("l");
  const token = url.searchParams.get("t");
  if (leadId) return unsubscribeLead(request, leadId, token);
  const orgId = url.searchParams.get("o");
  if (!orgId || !token || !verifyUnsubscribeToken(orgId, token)) {
    return Response.json({ error: "Invalid unsubscribe link." }, { status: 400 });
  }

  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      ?.includes("application/x-www-form-urlencoded")
  ) {
    return Response.json({ error: "Invalid one-click request." }, { status: 400 });
  }
  const body = new URLSearchParams(await request.text());
  if (body.get("List-Unsubscribe") !== "One-Click") {
    return Response.json({ error: "Invalid one-click request." }, { status: 400 });
  }
  const org = await db.organization.findUnique({
    where: { id: orgId },
    select: { id: true },
  });
  if (!org) return Response.json({ error: "Account not found." }, { status: 404 });

  await db.organization.update({
    where: { id: orgId },
    data: { announcementsOptOut: true },
  });
  return new Response(null, { status: 204 });
}

/** One-click unsubscribe for a marketing lead's nurture emails (RFC 8058). */
async function unsubscribeLead(
  request: Request,
  leadId: string,
  token: string | null,
): Promise<Response> {
  if (!token || !verifyLeadUnsubscribeToken(leadId, token)) {
    return Response.json({ error: "Invalid unsubscribe link." }, { status: 400 });
  }
  // RFC 8058 senders may post urlencoded or multipart; formData() reads both.
  const body = await request.formData().catch(() => null);
  if (body?.get("List-Unsubscribe") !== "One-Click") {
    return Response.json({ error: "Invalid one-click request." }, { status: 400 });
  }
  await unsubscribeLeadEmail(leadId);
  return new Response(null, { status: 204 });
}
