import Link from "next/link";
import { Button, Card, CardHeader, Field, Input, LinkButton, PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { SHEET_KEY } from "@/lib/salesCalls";
import { requireSalesManager } from "@/lib/salesCallsAccess";
import { importCallList } from "../actions";

export const dynamic = "force-dynamic";

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const me = await requireSalesManager();
  const sp = await searchParams;
  const sheet = await db.shopSetting.findUnique({
    where: { orgId_key: { orgId: me.orgId, key: SHEET_KEY } },
  });

  return (
    <div className="max-w-2xl">
      <div className="mb-3 text-sm">
        <Link href="/calls" className="text-zinc-500 hover:underline">
          ← Call list
        </Link>
      </div>
      <PageHeader
        eyebrow="Sales calls"
        title="Import / export"
        description="Import adds new shops and refreshes shop details. Calls already logged here are never overwritten, and a do-not-call mark is never removed by an import."
      />
      {sp.imported !== undefined && (
        <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          {`Added ${sp.imported} shops, refreshed ${sp.updated}, skipped ${sp.skipped} rows with no shop name, no phone or a repeated phone. ${sp.dnc} numbers on the "Do not call" tab.`}
        </div>
      )}
      {sp.error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <div className="space-y-6">
        <Card>
          <CardHeader
            title="From the Google Sheet"
            description="Share it as 'Anyone with the link'. Reads the 'Call list' tab, and the 'Do not call' tab if there is one. Run it again any time to pull in what was logged in the Sheet."
          />
          <form action={importCallList} className="space-y-3 p-5">
            <Field label="Google Sheet link">
              <Input
                name="sheetUrl"
                type="url"
                required
                defaultValue={sheet?.value ?? ""}
                placeholder="https://docs.google.com/spreadsheets/d/…"
              />
            </Field>
            <Field label="Tab name">
              <Input name="tab" defaultValue="Call list" />
            </Field>
            <Button type="submit">Import from Sheet</Button>
          </form>
        </Card>

        <Card>
          <CardHeader
            title="From a CSV file"
            description="Needs a Shop and a Phone column. City, State, Street address, Status, Notes, Spoke with and Follow-up date are read when present."
          />
          <form action={importCallList} className="space-y-3 p-5">
            <input
              type="file"
              name="file"
              accept=".csv,text/csv"
              required
              className="block text-sm"
            />
            <Button type="submit" variant="secondary">
              Import CSV
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Export" description="Download the whole list with every call result, as a CSV that opens in Google Sheets or Excel." />
          <div className="p-5">
            <LinkButton href="/calls/export" variant="secondary">
              Download CSV
            </LinkButton>
          </div>
        </Card>

        <p className="text-sm text-zinc-500">
          To give someone a caller login, add them under{" "}
          <Link href="/settings/users" className="underline">
            Logins
          </Link>{" "}
          with the Staff role. Staff only see the call list and script.
        </p>
      </div>
    </div>
  );
}
