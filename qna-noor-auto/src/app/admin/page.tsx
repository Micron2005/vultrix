import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  PageHeader,
  Select,
} from "@/components/ui";
import { ACTIVE_RO_WHERE, db } from "@/lib/db";
import { requireSuperadmin, roleLabel } from "@/lib/session";
import { APP_NAME } from "@/lib/branding";
import {
  describeBilling,
  subscriptionIsDead,
  TRIAL_DAYS,
} from "@/lib/billing";
import {
  createBusiness,
  extendTrial,
  renameBusiness,
  setFreeAccount,
  setSalesCalls,
  setBusinessStatus,
  adminResetUserPassword,
} from "./actions";
import { DeleteBusiness } from "./DeleteBusiness";
import { accountTypeLabel } from "./labels";

export const dynamic = "force-dynamic";

const NOTICES: Record<string, string> = {
  created: "Account created.",
  suspended: "Account put on hold.",
  reactivated: "Account reactivated.",
  "reactivated-no-sub":
    "Reactivated. No subscription was started because its trial date had passed — use Extend free trial or Free account.",
  renamed: "Account renamed.",
  deleted: "Account deleted.",
  "trial-extended": "Free trial extended.",
  "free-on": "Free account on — Stripe subscription canceled, never billed.",
  "free-off": "Free account off — normal billing with a fresh free trial.",
  "sales-on": "Sales calling turned on. Sign in as that account's owner to import the call list.",
  "sales-off": "Sales calling turned off. Its call list is kept.",
  "password-reset": "Password updated. Share the new password with the owner.",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams?: Promise<{ saved?: string; error?: string }>;
}) {
  await requireSuperadmin();
  const sp = (await searchParams) ?? {};

  const orgs = await db.organization.findMany({
    orderBy: [{ status: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          users: true,
          customers: true,
          repairOrders: { where: ACTIVE_RO_WHERE },
        },
      },
      users: {
        orderBy: { createdAt: "asc" },
        select: { id: true, username: true, role: true, isActive: true },
      },
    },
  });
  return (
    <div>
      <PageHeader
        title="Manage accounts"
        description={`Platform controls for ${APP_NAME}. Create an account, put one on hold, or delete it.`}
      />

      {sp.error && (
        <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}
      {sp.saved && NOTICES[sp.saved] && (
        <div className="mb-4 rounded-md bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
          {NOTICES[sp.saved]}
        </div>
      )}

      <Card className="mb-6 max-w-2xl">
        <CardHeader title="Marketing flyer" />
        <div className="space-y-3 p-4">
          <p className="text-sm text-zinc-600">
            A print-ready, one-page flyer for selling Vultrix to other shops —
            features, price, and a QR code that takes them straight to a free
            trial, with your contact info on it. Open it, then print it or save
            it as a PDF to text or email.
          </p>
          <a
            href="/flyer"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-md bg-[var(--vx-accent-600)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--vx-accent-700)]"
            data-testid="open-flyer"
          >
            Open printable flyer →
          </a>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-[1fr_1.6fr]">
        <Card>
          <CardHeader title="Add an account" />
          <form action={createBusiness} className="p-4 space-y-3">
            <Field label="Account name">
              <div className="space-y-1">
                <Input name="name" required placeholder="e.g. Drive Nation Auto" />
                <p className="text-xs text-zinc-500">
                  The business name, or the person&apos;s full name for a
                  personal account.
                </p>
              </div>
            </Field>
            <Field label="Account type">
              <Select name="accountType" defaultValue="AUTO_SHOP">
                <option value="AUTO_SHOP">Auto shop</option>
                <option value="BUSINESS">Business</option>
                <option value="PERSONAL">Personal</option>
              </Select>
            </Field>
            <label className="flex items-start gap-2 text-sm text-zinc-700">
              <input type="checkbox" name="invoices" className="mt-0.5 h-4 w-4" />
              <span>
                <span className="block font-medium text-zinc-800">
                  Include invoices and customers
                </span>
                <span className="block text-xs text-zinc-500">
                  This only affects personal accounts; shop and business
                  accounts get everything.
                </span>
              </span>
            </label>
            <Field label="Owner username">
              <Input
                name="username"
                required
                autoCapitalize="none"
                placeholder="e.g. drivenation"
              />
            </Field>
            <Field label="Owner password">
              <Input
                name="password"
                type="text"
                required
                minLength={6}
                placeholder="At least 6 characters"
              />
            </Field>
            <p className="text-xs text-zinc-500">
              Creates the account plus its first owner login. Share these
              credentials with the owner; they can change the password and add
              staff from their Logins page.
            </p>
            <Button type="submit">Create account</Button>
          </form>
        </Card>

        <Card>
          <CardHeader title={`Accounts (${orgs.length})`} />
          {orgs.length === 0 ? (
            <div className="p-4 text-sm text-zinc-500">No accounts yet.</div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {orgs.map((org) => {
                const suspended = org.status === "SUSPENDED";
                return (
                  <div key={org.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-zinc-900">
                          {org.name}
                          <span className="ml-2 rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-600">
                            {accountTypeLabel(org.accountType)}
                          </span>
                          {org.billingExempt && (
                            <span className="ml-2 rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-800">
                              Free account
                            </span>
                          )}
                          {org.musicAddon && (
                            <span className="ml-2 rounded bg-indigo-100 px-1.5 py-0.5 text-xs text-indigo-800">
                              Music
                            </span>
                          )}
                          {suspended && (
                            <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                              On hold
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-zinc-400">
                          Joined {org.createdAt.toLocaleDateString()}
                        </div>
                        <div className="text-xs text-zinc-500">
                          {org._count.users} logins · {org._count.customers}{" "}
                          customers · {org._count.repairOrders} tickets
                        </div>
                        <div className="text-xs text-zinc-400">
                          {describeBilling(org)}
                        </div>
                        {!org.billingExempt &&
                          !org.musicAddon &&
                          org.musicAddonGraceUntil &&
                          org.musicAddonGraceUntil > new Date() && (
                            <div className="text-xs text-zinc-500">
                              Music free until{" "}
                              {org.musicAddonGraceUntil.toLocaleDateString()}
                            </div>
                          )}
                        {!org.billingExempt &&
                          subscriptionIsDead(org.subscriptionStatus) &&
                          org.stripeCustomerId && (
                            <div className="text-xs text-zinc-500">
                              Subscription canceled in Stripe — Reactivate
                              restarts it only if its trial date is still in the
                              future; otherwise use Extend free trial.
                            </div>
                          )}
                      </div>
                      <form action={setBusinessStatus}>
                        <input type="hidden" name="orgId" value={org.id} />
                        <input
                          type="hidden"
                          name="status"
                          value={suspended ? "ACTIVE" : "SUSPENDED"}
                        />
                        <button
                          type="submit"
                          className={
                            "inline-flex items-center justify-center rounded-md font-medium h-8 px-3 text-sm " +
                            (suspended
                              ? "bg-[var(--vx-accent-600)] text-[var(--vx-accent-fg)] hover:bg-[var(--vx-accent-700)]"
                              : "bg-white text-amber-700 border border-amber-300 hover:bg-amber-50")
                          }
                        >
                          {suspended ? "Reactivate" : "Put on hold"}
                        </button>
                      </form>
                    </div>

                    <form
                      action={renameBusiness}
                      className="flex items-center gap-2"
                    >
                      <input type="hidden" name="orgId" value={org.id} />
                      <input
                        name="name"
                        defaultValue={org.name}
                        className="flex-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                        aria-label="Business name"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center rounded-md font-medium h-8 px-3 text-sm bg-white text-zinc-900 border border-zinc-300 hover:bg-zinc-50"
                      >
                        Rename
                      </button>
                    </form>

                    <form
                      action={setFreeAccount}
                      className="flex flex-wrap items-center gap-2 rounded-md border border-zinc-200 p-2"
                    >
                      <input type="hidden" name="orgId" value={org.id} />
                      <input
                        type="hidden"
                        name="free"
                        value={org.billingExempt ? "off" : "on"}
                      />
                      <button
                        type="submit"
                        className={
                          "inline-flex items-center justify-center rounded-md font-medium h-8 px-3 text-sm " +
                          (org.billingExempt
                            ? "bg-white text-zinc-900 border border-zinc-300 hover:bg-zinc-50"
                            : "bg-white text-green-800 border border-green-300 hover:bg-green-50")
                        }
                      >
                        {org.billingExempt
                          ? "Turn off free account"
                          : "Make free account (no billing)"}
                      </button>
                      <p className="text-xs text-zinc-500">
                        {org.billingExempt
                          ? `Starts a normal subscription with a fresh ${TRIAL_DAYS}-day trial${org.stripeCustomerId ? " on the saved card." : "."}`
                          : "Cancels the Stripe subscription. Access stays on forever, never charged."}
                      </p>
                    </form>

                    <form
                      action={setSalesCalls}
                      className="flex flex-wrap items-center gap-2 rounded-md border border-zinc-200 p-2"
                    >
                      <input type="hidden" name="orgId" value={org.id} />
                      <input
                        type="hidden"
                        name="enabled"
                        value={org.salesCallsEnabled ? "off" : "on"}
                      />
                      <button
                        type="submit"
                        className="inline-flex h-8 items-center justify-center rounded-md border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
                      >
                        {org.salesCallsEnabled
                          ? "Turn off sales calling"
                          : "Turn on sales calling"}
                      </button>
                      <p className="text-xs text-zinc-500">
                        {org.salesCallsEnabled
                          ? "This account has the Calls workspace. Its staff logins only see the call list and script."
                          : "Only for Vultrix's own sales account: adds a shared call list, script and call log."}
                      </p>
                    </form>

                    {!org.billingExempt && (
                      <form
                        action={extendTrial}
                        className="flex flex-wrap items-center gap-2 rounded-md border border-amber-200 bg-amber-50/60 p-2"
                      >
                        <input type="hidden" name="orgId" value={org.id} />
                        <span className="text-xs font-medium text-amber-800">
                          Extend free trial
                        </span>
                        <input
                          name="days"
                          type="number"
                          min={1}
                          defaultValue={TRIAL_DAYS}
                          aria-label="Trial days"
                          className="w-16 rounded-md border border-amber-300 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                        />
                        <span className="text-xs text-amber-800">days from</span>
                        <select
                          name="from"
                          defaultValue="signup"
                          aria-label="Extend trial from"
                          className="rounded-md border border-amber-300 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                        >
                          <option value="signup">signup date</option>
                          <option value="today">today</option>
                        </select>
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center rounded-md font-medium h-8 px-3 text-sm bg-amber-500 text-zinc-950 hover:bg-amber-400"
                        >
                          Apply
                        </button>
                      </form>
                    )}

                    <div className="rounded-md border border-zinc-200 p-2 space-y-2">
                      <div className="text-xs font-medium text-zinc-600">
                        Logins ({org.users.length}) — reset a password
                      </div>
                      {org.users.map((u) => (
                        <form
                          key={u.id}
                          action={adminResetUserPassword}
                          className="flex items-center gap-2"
                          data-testid={`admin-reset-form-${u.username}`}
                        >
                          <input type="hidden" name="userId" value={u.id} />
                          <span
                            className="w-32 shrink-0 truncate text-xs text-zinc-700"
                            title={u.username}
                          >
                            {u.username}
                            <span className="text-zinc-400">
                              {" "}
                              · {roleLabel(u.role)}
                            </span>
                          </span>
                          <input
                            name="password"
                            type="text"
                            required
                            minLength={6}
                            placeholder="new password"
                            aria-label={`New password for ${u.username}`}
                            className="flex-1 rounded-md border border-zinc-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                            data-testid={`admin-reset-input-${u.username}`}
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center justify-center rounded-md font-medium h-8 px-3 text-sm bg-white text-zinc-900 border border-zinc-300 hover:bg-zinc-50"
                            data-testid={`admin-reset-submit-${u.username}`}
                          >
                            Set
                          </button>
                        </form>
                      ))}
                      <p className="text-[11px] text-zinc-400">
                        Sets the password instantly (no email). Share it with the
                        owner; they can change it later from their Logins page.
                      </p>
                    </div>

                    <DeleteBusiness orgId={org.id} name={org.name} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

    </div>
  );
}
