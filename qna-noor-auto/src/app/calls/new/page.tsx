import Link from "next/link";
import { Button, Card, Field, Input, PageHeader, Textarea } from "@/components/ui";
import { requireSalesCaller } from "@/lib/salesCallsAccess";
import { addProspect } from "../actions";

export const dynamic = "force-dynamic";

export default async function NewProspectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireSalesCaller();
  const sp = await searchParams;
  return (
    <div className="max-w-xl">
      <div className="mb-3 text-sm">
        <Link href="/calls" className="text-zinc-500 hover:underline">
          ← Call list
        </Link>
      </div>
      <PageHeader eyebrow="Sales calls" title="Add a shop" />
      {sp.error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}
      <Card>
        <form action={addProspect} className="space-y-3 p-5">
          <Field label="Shop name">
            <Input name="shopName" required />
          </Field>
          <Field label="Phone">
            <Input name="phone" required type="tel" />
          </Field>
          <div className="grid grid-cols-[1fr_90px] gap-3">
            <Field label="City">
              <Input name="city" />
            </Field>
            <Field label="State">
              <Input name="state" maxLength={2} placeholder="VA" />
            </Field>
          </div>
          <Field label="Address">
            <Input name="address" />
          </Field>
          <Field label="Website">
            <Input name="website" />
          </Field>
          <Field label="Notes">
            <Textarea name="notes" rows={3} />
          </Field>
          <Button type="submit">Add shop</Button>
        </form>
      </Card>
    </div>
  );
}
