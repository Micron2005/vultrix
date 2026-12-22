import Link from "next/link";
import type { Prisma } from "@prisma/client";
import {
  Badge,
  Card,
  EmptyState,
  Input,
  LinkButton,
  PageHeader,
  Table,
  TBody,
  TD,
  THead,
  TR,
} from "@/components/ui";
import { db } from "@/lib/db";
import { orgTimeZone } from "@/lib/orgTimezone";
import {
  callWindow,
  formatPhone,
  needsNationalDncCheck,
  statusLabel,
  statusTone,
  telHref,
} from "@/lib/salesCalls";
import { requireSalesCaller } from "@/lib/salesCallsAccess";
import { formatDateInTimeZone, localCalendarDay } from "@/lib/timezone";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

const TABS = [
  { key: "next", label: "Up next" },
  { key: "callbacks", label: "Callbacks" },
  { key: "sold", label: "Sold" },
  { key: "closed", label: "Closed" },
  { key: "dnc", label: "Do not call" },
  { key: "all", label: "All" },
] as const;
type Tab = (typeof TABS)[number]["key"];

function tabWhere(tab: Tab, now: Date): Prisma.SalesProspectWhereInput {
  switch (tab) {
    case "next":
      return {
        doNotCall: false,
        status: { in: ["NEW", "NO_ANSWER", "VOICEMAIL"] },
        OR: [{ followUpAt: null }, { followUpAt: { lte: now } }],
      };
    case "callbacks":
      return {
        doNotCall: false,
        OR: [
          { status: { in: ["CALLBACK", "INTERESTED"] } },
          {
            followUpAt: { gt: now },
            status: { in: ["NEW", "NO_ANSWER", "VOICEMAIL"] },
          },
        ],
      };
    case "sold":
      return { status: "SOLD" };
    case "closed":
      return { doNotCall: false, status: { in: ["NOT_INTERESTED", "WRONG_NUMBER"] } };
    case "dnc":
      return { doNotCall: true };
    default:
      return {};
  }
}

function tabOrder(tab: Tab): Prisma.SalesProspectOrderByWithRelationInput[] {
  if (tab === "callbacks") {
    return [{ followUpAt: { sort: "asc", nulls: "last" } }, { lastCalledAt: "asc" }];
  }
  if (tab === "next") {
    return [{ callCount: "asc" }, { listNumber: "asc" }, { createdAt: "asc" }];
  }
  return [{ lastCalledAt: { sort: "desc", nulls: "last" } }, { listNumber: "asc" }];
}

export default async function CallsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const me = await requireSalesCaller();
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.key === sp.tab) ? (sp.tab as Tab) : "next";
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const now = new Date();
  const tz = await orgTimeZone(me.orgId);

  const where: Prisma.SalesProspectWhereInput = {
    orgId: me.orgId,
    AND: [
      tabWhere(tab, now),
      q
        ? {
            OR: [
              { shopName: { contains: q, mode: "insensitive" } },
              { city: { contains: q, mode: "insensitive" } },
              { state: { equals: q.toUpperCase() } },
              { phone: { contains: q } },
              ...(q.replace(/\D/g, "").length >= 3
                ? [{ phoneKey: { contains: q.replace(/\D/g, "") } }]
                : []),
            ],
          }
        : {},
    ],
  };

  const today = localCalendarDay(now, tz);
  const [prospects, total, counts, totalAll, callsToday] = await Promise.all([
    db.salesProspect.findMany({
      where,
      orderBy: tabOrder(tab),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.salesProspect.count({ where }),
    Promise.all(
      TABS.map((t) =>
        db.salesProspect.count({ where: { orgId: me.orgId, ...tabWhere(t.key, now) } }),
      ),
    ),
    db.salesProspect.count({ where: { orgId: me.orgId } }),
    db.salesCall.findMany({
      where: {
        orgId: me.orgId,
        createdAt: { gte: new Date(now.getTime() - 36 * 3600_000) },
        outcome: { not: "DNC_CLEARED" },
      },
      select: { callerName: true, createdAt: true, outcome: true },
    }),
  ]);

  const todayByCaller = new Map<string, { calls: number; sold: number }>();
  for (const c of callsToday) {
    if (localCalendarDay(c.createdAt, tz) !== today) continue;
    const row = todayByCaller.get(c.callerName) ?? { calls: 0, sold: 0 };
    row.calls++;
    if (c.outcome === "SOLD") row.sold++;
    todayByCaller.set(c.callerName, row);
  }
  const mine = todayByCaller.get(me.username) ?? { calls: 0, sold: 0 };
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const qs = (extra: Record<string, string>) =>
    `/calls?${new URLSearchParams({ tab, ...(q ? { q } : {}), ...extra }).toString()}`;

  return (
    <div>
      <PageHeader
        eyebrow="Sales calls"
        title="Call list"
        description={`${totalAll} shops on the list. You've logged ${mine.calls} call${mine.calls === 1 ? "" : "s"} today.`}
        actions={
          <>
            <LinkButton href="/calls/script" variant="secondary">
              Script
            </LinkButton>
            <LinkButton href="/calls/new" variant="secondary">
              Add shop
            </LinkButton>
            {me.canManage && (
              <LinkButton href="/calls/import" variant="secondary">
                Import / export
              </LinkButton>
            )}
          </>
        }
      />

      {sp.saved && sp.empty && (
        <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Saved. Nothing else is up next right now (or every shop left is outside calling hours).
        </div>
      )}
      {sp.error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      {me.canManage && todayByCaller.size > 0 && (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          <span className="text-zinc-500">Today:</span>
          {[...todayByCaller.entries()].map(([name, row]) => (
            <Badge key={name} tone="neutral">
              {name}: {row.calls} call{row.calls === 1 ? "" : "s"}
              {row.sold ? `, ${row.sold} sold` : ""}
            </Badge>
          ))}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map((t, i) => (
          <Link
            key={t.key}
            href={`/calls?tab=${t.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={
              "rounded-full border px-3 py-1 text-sm " +
              (t.key === tab
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50")
            }
          >
            {t.label} <span className="opacity-70">{counts[i]}</span>
          </Link>
        ))}
        <form action="/calls" className="ml-auto flex gap-2">
          <input type="hidden" name="tab" value={tab} />
          <Input name="q" defaultValue={q} placeholder="Search shop, city, state, phone" />
        </form>
      </div>

      {totalAll === 0 ? (
        <EmptyState
          title="The call list is empty"
          description={
            me.canManage
              ? "Import the Google Sheet to load the shops."
              : "Ask the owner to import the call list."
          }
          action={
            me.canManage ? <LinkButton href="/calls/import">Import call list</LinkButton> : undefined
          }
        />
      ) : prospects.length === 0 ? (
        <EmptyState title="No shops here" description="Try another tab or search." />
      ) : (
        <Card>
          <Table>
            <THead>
              <TR>
                <TD>Shop</TD>
                <TD>Phone</TD>
                <TD>Their time</TD>
                <TD>Status</TD>
                <TD>Last call</TD>
                <TD>Follow up</TD>
              </TR>
            </THead>
            <TBody>
              {prospects.map((p) => {
                const win = callWindow(p.state, now);
                return (
                  <TR key={p.id}>
                    <TD>
                      <Link href={`/calls/${p.id}`} className="font-medium text-zinc-900 hover:underline">
                        {p.shopName}
                      </Link>
                      <div className="text-xs text-zinc-500">
                        {[p.city, p.state].filter(Boolean).join(", ")}
                        {p.priority ? ` · ${p.priority}` : ""}
                      </div>
                    </TD>
                    <TD>
                      {p.doNotCall ? (
                        <span className="text-zinc-400 line-through">{formatPhone(p.phone)}</span>
                      ) : needsNationalDncCheck(p.nationalDncCheckedAt, now) ? (
                        // Dialing waits for the registry check on the shop page.
                        <Link href={`/calls/${p.id}`} className="whitespace-nowrap text-zinc-700 hover:underline">
                          {formatPhone(p.phone)}
                          <span className="block text-xs text-amber-700">Check DNC first</span>
                        </Link>
                      ) : (
                        <a href={telHref(p.phone)} className="whitespace-nowrap text-[var(--vx-accent-700)] hover:underline">
                          {formatPhone(p.phone)}
                        </a>
                      )}
                    </TD>
                    <TD>
                      {win.localTime ? (
                        <span className={win.ok ? "text-zinc-700" : "text-amber-700"}>
                          {win.localTime}
                          {win.ok ? "" : " (not now)"}
                        </span>
                      ) : (
                        <span className="text-zinc-400">Unknown</span>
                      )}
                    </TD>
                    <TD>
                      <Badge tone={p.doNotCall ? "danger" : statusTone(p.status)}>
                        {p.doNotCall ? "Do not call" : statusLabel(p.status)}
                      </Badge>
                    </TD>
                    <TD className="text-xs text-zinc-500">
                      {p.lastCalledAt
                        ? `${formatDateInTimeZone(p.lastCalledAt, tz)} by ${p.lastCallerName || "?"} (${p.callCount}x)`
                        : "Never"}
                    </TD>
                    <TD className="text-xs text-zinc-500">
                      {p.followUpAt ? p.followUpAt.toISOString().slice(0, 10) : ""}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </Card>
      )}

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={qs({ page: String(page - 1) })}>← Previous</Link> : <span />}
          <span className="text-zinc-500">
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={qs({ page: String(page + 1) })}>Next →</Link> : <span />}
        </div>
      )}

      <p className="mt-6 text-xs text-zinc-500">
        Before each call, check the number on the National Do Not Call Registry (the shop page has the
        link). Call between 9am and 8pm the shop&apos;s time. Say your first and last name and that
        you&apos;re calling for Vultrix. If anyone asks not to be called again, log it as &quot;Do not call&quot; right away: that
        hides the shop from everyone.
      </p>
    </div>
  );
}
