import { Button, Card, CardHeader, EmptyState, PageHeader, Select } from "@/components/ui";
import { db } from "@/lib/db";
import { requireSuperadmin } from "@/lib/session";
import {
  formatUsd,
  freeSlotsLeft,
  promoSlotHolding,
  WEBSITE_STATUSES,
} from "@/lib/websiteOffer";
import { updateWebsiteOrder } from "./actions";

export const dynamic = "force-dynamic";

function fmt(d: Date): string {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(d);
}

export default async function AdminWebsitesPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  await requireSuperadmin();
  const sp = (await searchParams) ?? {};
  const orders = await db.websiteOrder.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
  const promoTaken = orders.filter((o) => o.plan === "PROMO" && promoSlotHolding(o.status)).length;
  const paid = orders.filter((o) => o.paidAt).length;

  return (
    <div>
      <PageHeader
        title="Websites"
        description={`Orders from /websites. ${paid} paid. Free spots left: ${freeSlotsLeft(promoTaken)}. Free requests take a spot only when you move them to BUILDING. For paid orders, give the shop a 365-day trial from Businesses once their account exists.`}
      />
      {sp.saved && (
        <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Saved.
        </div>
      )}
      {sp.error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error === "full"
            ? "All free spots are taken. Decline or cancel another free site first."
            : sp.error === "stale"
              ? "Notes saved, but the status changed meanwhile (for example a payment came in). Check it and try again."
              : "Couldn't save that change."}
        </div>
      )}
      <Card>
        <CardHeader title={`All orders (${orders.length})`} />
        {orders.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No website orders yet" description="Orders and free-website requests show up here." />
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {orders.map((o) => (
              <li key={o.id} className="space-y-2 p-4 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-base font-semibold">
                    {o.shopName}{" "}
                    <span className="text-xs font-normal text-zinc-500">
                      {o.plan === "PAID" ? `Paid package ${formatUsd(o.amountCents)}` : "Free (promotion)"} · {o.status}
                      {o.paidAt ? ` · paid ${fmt(o.paidAt)}` : ""}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-500">{fmt(o.createdAt)}</div>
                </div>
                <div className="text-zinc-700">
                  {o.contactName} · {o.email} · {o.phone}
                  {o.city || o.state ? ` · ${[o.address, o.city, o.state].filter(Boolean).join(", ")}` : ""}
                </div>
                {o.domain && (
                  <div>
                    Domain: {o.domain} {o.hasDomain ? "(they own it)" : "(wants this)"}
                  </div>
                )}
                {o.services && <div className="whitespace-pre-wrap">Services: {o.services}</div>}
                {o.hours && <div className="whitespace-pre-wrap">Hours: {o.hours}</div>}
                {o.photosLink && (
                  <div>
                    Photos:{" "}
                    <a href={o.photosLink} className="underline" rel="noreferrer noopener" target="_blank">
                      {o.photosLink}
                    </a>
                  </div>
                )}
                {o.notes && <div className="whitespace-pre-wrap">Notes: {o.notes}</div>}
                <form action={updateWebsiteOrder} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="shownStatus" value={o.status} />
                  <Select name="status" defaultValue={o.status} aria-label="Status">
                    {WEBSITE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                  <input
                    name="adminNotes"
                    defaultValue={o.adminNotes}
                    placeholder="Private notes"
                    aria-label="Private notes"
                    className="min-w-0 flex-1 rounded-md border border-zinc-300 px-2 py-1.5"
                  />
                  <Button type="submit" size="sm">
                    Save
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
