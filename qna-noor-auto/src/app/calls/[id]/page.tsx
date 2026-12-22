import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  PageHeader,
  Textarea,
} from "@/components/ui";
import { db } from "@/lib/db";
import { orgTimeZone } from "@/lib/orgTimezone";
import {
  CALL_OUTCOMES,
  callWindow,
  formatPhone,
  NATIONAL_DNC_URL,
  needsNationalDncCheck,
  SCRIPT_KEY,
  statusLabel,
  statusTone,
  telHref,
} from "@/lib/salesCalls";
import { requireSalesCaller } from "@/lib/salesCallsAccess";
import { formatInTimeZone } from "@/lib/timezone";
import {
  clearDoNotCall,
  logCall,
  recordNationalDncCheck,
  saveProspectNotes,
} from "../actions";

export const dynamic = "force-dynamic";

function dateValue(d: Date | null): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

export default async function ProspectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const me = await requireSalesCaller();
  const { id } = await params;
  const sp = await searchParams;
  const prospect = await db.salesProspect.findFirst({
    where: { id, orgId: me.orgId },
    include: { calls: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!prospect) notFound();
  const [tz, script] = await Promise.all([
    orgTimeZone(me.orgId),
    db.shopSetting.findUnique({
      where: { orgId_key: { orgId: me.orgId, key: SCRIPT_KEY } },
    }),
  ]);
  const win = callWindow(prospect.state);
  const dncCheckDue = needsNationalDncCheck(prospect.nationalDncCheckedAt);

  return (
    <div>
      <div className="mb-3 text-sm">
        <Link href="/calls" className="text-zinc-500 hover:underline">
          ← Call list
        </Link>
      </div>
      <PageHeader
        eyebrow={[prospect.city, prospect.state].filter(Boolean).join(", ") || undefined}
        title={prospect.shopName}
        description={
          <>
            <Badge tone={prospect.doNotCall ? "danger" : statusTone(prospect.status)}>
              {prospect.doNotCall ? "Do not call" : statusLabel(prospect.status)}
            </Badge>{" "}
            {prospect.callCount > 0
              ? `Called ${prospect.callCount}x, last by ${prospect.lastCallerName}`
              : "Not called yet"}
            {prospect.priority ? ` · ${prospect.priority}` : ""}
          </>
        }
      />

      {sp.saved && (
        <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Saved.
        </div>
      )}
      {sp.error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}
      {prospect.doNotCall && (
        <div className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-3 text-sm text-red-800">
          <strong>Do not call this shop.</strong> They asked not to be called
          {prospect.doNotCallAt ? ` (${formatInTimeZone(prospect.doNotCallAt, tz, { dateStyle: "medium" })})` : ""}. Keep it this way for
          10 years.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardBody className="space-y-3">
              {!prospect.doNotCall && dncCheckDue && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                  <p className="font-medium">Step 1: check the Do Not Call Registry</p>
                  <p className="mt-1">
                    Look up {formatPhone(prospect.phone)} on{" "}
                    <a href={NATIONAL_DNC_URL} target="_blank" rel="noreferrer" className="underline">
                      telemarketing.donotcall.gov
                    </a>
                    {prospect.nationalDncCheckedAt ? " again (the last check is over 31 days old)" : ""}, then
                    pick what it said.
                  </p>
                  <form action={recordNationalDncCheck} className="mt-2 flex flex-wrap gap-2">
                    <input type="hidden" name="prospectId" value={prospect.id} />
                    <Button type="submit" name="result" value="clear" size="sm">
                      Not on the list
                    </Button>
                    <Button type="submit" name="result" value="listed" size="sm" variant="danger">
                      On the list (don&apos;t call)
                    </Button>
                  </form>
                </div>
              )}
              {!prospect.doNotCall && !dncCheckDue && (
                <a
                  href={telHref(prospect.phone)}
                  className="flex h-12 items-center justify-center rounded-lg bg-[var(--vx-accent-600)] text-lg font-semibold text-[var(--vx-accent-fg)] hover:bg-[var(--vx-accent-700)]"
                >
                  Call {formatPhone(prospect.phone)}
                </a>
              )}
              <div className="text-sm">
                {win.localTime ? (
                  <span className={win.ok ? "text-zinc-700" : "font-medium text-amber-700"}>
                    It&apos;s {win.localTime} there.
                    {win.ok ? " OK to call." : " Outside 9am to 8pm, call later."}
                  </span>
                ) : (
                  <span className="text-zinc-500">Time zone unknown: check it&apos;s 9am to 8pm there.</span>
                )}
              </div>
              <dl className="grid grid-cols-[110px_1fr] gap-y-1 text-sm">
                {prospect.address && (
                  <>
                    <dt className="text-zinc-500">Address</dt>
                    <dd>{prospect.address}</dd>
                  </>
                )}
                {prospect.website && (
                  <>
                    <dt className="text-zinc-500">Old website</dt>
                    <dd className="break-all">{prospect.website}</dd>
                  </>
                )}
                {prospect.spokeWith && (
                  <>
                    <dt className="text-zinc-500">Spoke with</dt>
                    <dd>{prospect.spokeWith}</dd>
                  </>
                )}
                {prospect.interestedIn && (
                  <>
                    <dt className="text-zinc-500">Interested in</dt>
                    <dd>{prospect.interestedIn}</dd>
                  </>
                )}
                {prospect.budget && (
                  <>
                    <dt className="text-zinc-500">Budget</dt>
                    <dd>{prospect.budget}</dd>
                  </>
                )}
                {prospect.nationalDncCheckedAt && (
                  <>
                    <dt className="text-zinc-500">DNC checked</dt>
                    <dd>{formatInTimeZone(prospect.nationalDncCheckedAt, tz, { dateStyle: "medium" })}</dd>
                  </>
                )}
                {prospect.followUpAt && (
                  <>
                    <dt className="text-zinc-500">Follow up</dt>
                    <dd>{dateValue(prospect.followUpAt)}</dd>
                  </>
                )}
              </dl>
            </CardBody>
          </Card>

          {!prospect.doNotCall && !dncCheckDue && (
            <Card>
              <CardHeader title="Log this call" description="Pick what happened. Everyone on the team sees it." />
              <form action={logCall} className="space-y-4 p-5">
                <input type="hidden" name="prospectId" value={prospect.id} />
                <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <legend className="sr-only">Outcome</legend>
                  {CALL_OUTCOMES.map((o) => (
                    <label
                      key={o.key}
                      className={
                        "flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm has-[:checked]:border-zinc-900 has-[:checked]:bg-zinc-900 has-[:checked]:text-white " +
                        (o.key === "DO_NOT_CALL" ? "border-red-300 text-red-700" : "border-zinc-300")
                      }
                    >
                      <input type="radio" name="outcome" value={o.key} required className="sr-only" />
                      {o.label}
                    </label>
                  ))}
                </fieldset>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Spoke with">
                    <Input name="spokeWith" placeholder="Name / role" defaultValue="" />
                  </Field>
                  <Field label="Interested in">
                    <Input name="interestedIn" placeholder="Website, Vultrix, both" />
                  </Field>
                  <Field label="Budget">
                    <Input name="budget" placeholder="$" />
                  </Field>
                  <Field label="Follow-up date">
                    <Input name="followUpAt" type="date" />
                  </Field>
                </div>
                <Field label="What happened">
                  <Textarea name="note" rows={3} placeholder="Short note for the next caller" />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" name="next" value="1">
                    Save &amp; next shop
                  </Button>
                  <Button type="submit" variant="secondary">
                    Save
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <Card>
            <CardHeader title="Notes" />
            <form action={saveProspectNotes} className="space-y-3 p-5">
              <input type="hidden" name="prospectId" value={prospect.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Spoke with">
                  <Input name="spokeWith" defaultValue={prospect.spokeWith} />
                </Field>
                <Field label="Interested in">
                  <Input name="interestedIn" defaultValue={prospect.interestedIn} />
                </Field>
                <Field label="Budget">
                  <Input name="budget" defaultValue={prospect.budget} />
                </Field>
                <Field label="Follow-up date">
                  <Input name="followUpAt" type="date" defaultValue={dateValue(prospect.followUpAt)} />
                </Field>
              </div>
              <Textarea name="notes" rows={4} defaultValue={prospect.notes} />
              <Button type="submit" variant="secondary">
                Save notes
              </Button>
            </form>
          </Card>

          {prospect.doNotCall && me.canManage && (
            <Card>
              <CardHeader
                title="Take off do-not-call"
                description="Only if it was marked by mistake. A real opt-out must stay for 10 years."
              />
              <form action={clearDoNotCall} className="flex flex-wrap gap-2 p-5">
                <input type="hidden" name="prospectId" value={prospect.id} />
                <Input name="reason" required placeholder="Why (e.g. wrong shop marked)" />
                <Button type="submit" variant="danger">
                  Clear do-not-call
                </Button>
              </form>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Call history" />
            <CardBody>
              {prospect.calls.length === 0 ? (
                <p className="text-sm text-zinc-500">No calls logged yet.</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {prospect.calls.map((c) => (
                    <li key={c.id} className="border-b border-zinc-100 pb-2 last:border-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={c.outcome === "DNC_CLEARED" ? "warning" : statusTone(c.outcome)}>
                          {c.outcome === "DNC_CLEARED" ? "Do-not-call cleared" : statusLabel(c.outcome)}
                        </Badge>
                        <span className="text-xs text-zinc-500">
                          {formatInTimeZone(c.createdAt, tz, { dateStyle: "medium", timeStyle: "short" })} · {c.callerName}
                        </span>
                      </div>
                      {c.note && <p className="mt-1 whitespace-pre-wrap text-zinc-700">{c.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <details open={!prospect.doNotCall}>
              <summary className="cursor-pointer border-b border-zinc-200 px-5 py-4 text-sm font-semibold">
                Script
              </summary>
              <div className="max-h-[70vh] overflow-auto whitespace-pre-wrap p-5 text-sm leading-relaxed text-zinc-800">
                {script?.value?.trim() || "No script yet. The owner can add it under Script."}
              </div>
            </details>
          </Card>
        </div>
      </div>
    </div>
  );
}
