import { db } from "@/lib/db";
import { csvCell, statusLabel } from "@/lib/salesCalls";
import { requireSalesManager } from "@/lib/salesCallsAccess";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await requireSalesManager();
  const prospects = await db.salesProspect.findMany({
    where: { orgId: me.orgId },
    orderBy: [{ listNumber: "asc" }, { createdAt: "asc" }],
  });
  const header = [
    "#", "Priority", "Shop", "City", "State", "Street address", "Phone",
    "Old website", "Status", "Do not call", "Calls", "Last call",
    "Last caller", "Spoke with", "Interested in", "Budget",
    "Follow-up date", "Notes",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const p of prospects) {
    lines.push(
      [
        p.listNumber ?? "", p.priority, p.shopName, p.city, p.state, p.address,
        p.phone, p.website, statusLabel(p.status), p.doNotCall ? "Yes" : "",
        p.callCount, p.lastCalledAt?.toISOString().slice(0, 10) ?? "",
        p.lastCallerName, p.spokeWith, p.interestedIn, p.budget,
        p.followUpAt?.toISOString().slice(0, 10) ?? "", p.notes,
      ].map(csvCell).join(","),
    );
  }
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="vultrix-call-list.csv"',
      "cache-control": "no-store",
    },
  });
}
