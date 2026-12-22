import Link from "next/link";
import { Button, Card, CardBody, CardHeader, Field, Input, LinkButton, PageHeader, Textarea } from "@/components/ui";
import { db } from "@/lib/db";
import { SCRIPT_DOC_KEY, SCRIPT_KEY } from "@/lib/salesCalls";
import { requireSalesCaller } from "@/lib/salesCallsAccess";
import { saveScript } from "../actions";

export const dynamic = "force-dynamic";

export default async function ScriptPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const me = await requireSalesCaller();
  const sp = await searchParams;
  const [script, doc] = await Promise.all([
    db.shopSetting.findUnique({ where: { orgId_key: { orgId: me.orgId, key: SCRIPT_KEY } } }),
    db.shopSetting.findUnique({ where: { orgId_key: { orgId: me.orgId, key: SCRIPT_DOC_KEY } } }),
  ]);
  const editing = me.canManage && sp.edit === "1";

  return (
    <div>
      <div className="mb-3 text-sm">
        <Link href="/calls" className="text-zinc-500 hover:underline">
          ← Call list
        </Link>
      </div>
      <PageHeader
        eyebrow="Sales calls"
        title="Call script"
        actions={
          me.canManage && !editing ? (
            <LinkButton href="/calls/script?edit=1" variant="secondary">
              Update script
            </LinkButton>
          ) : undefined
        }
      />
      {sp.saved && (
        <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Script saved. Every caller sees it now.
        </div>
      )}
      {sp.error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      {editing ? (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Load from a Google Doc"
              description="The Doc must be shared as 'Anyone with the link can view'. Loading replaces the text below."
            />
            <form action={saveScript} className="space-y-3 p-5">
              <input type="hidden" name="fromDoc" value="1" />
              <Field label="Google Doc link">
                <Input
                  name="docUrl"
                  type="url"
                  defaultValue={doc?.value ?? ""}
                  placeholder="https://docs.google.com/document/d/…"
                />
              </Field>
              <Button type="submit">Load script from Doc</Button>
            </form>
          </Card>
          <Card>
            <CardHeader title="Or edit the text" />
            <form action={saveScript} className="space-y-3 p-5">
              <input type="hidden" name="docUrl" value={doc?.value ?? ""} />
              <Textarea name="script" rows={30} defaultValue={script?.value ?? ""} />
              <div className="flex gap-2">
                <Button type="submit">Save script</Button>
                <LinkButton href="/calls/script" variant="ghost">
                  Cancel
                </LinkButton>
              </div>
            </form>
          </Card>
        </div>
      ) : (
        <Card>
          <CardBody className="whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-800">
            {script?.value?.trim() ||
              (me.canManage
                ? "No script yet. Press Update script to load it from the Google Doc."
                : "No script yet. Ask the owner to add it.")}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
