import Image from "next/image";
import { confirmEmailOptIn } from "./actions";

export const dynamic = "force-dynamic";

// A button rather than a bare link, so mail scanners that open links can't
// confirm on someone's behalf.
export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams?: Promise<{ l?: string; t?: string; done?: string; error?: string }>;
}) {
  const params = (await searchParams) ?? {};
  let title: string;
  let body: string | null = null;
  if (params.done === "confirmed") {
    title = "You're subscribed.";
    body = "We'll send a few short emails with tips and offers. Every one has an unsubscribe link.";
  } else if (params.done === "unsubscribed") {
    title = "This address is unsubscribed.";
    body = "You unsubscribed earlier, so we won't send marketing emails. Contact us if that was a mistake.";
  } else if (params.error || !params.l || !params.t) {
    title = "This link is invalid or has expired.";
  } else {
    title = "Confirm Vultrix emails?";
  }
  const showForm = !params.done && !params.error && params.l && params.t;

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-10 text-zinc-900">
      <section className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <Image src="/brand/vultrix-mark-email.png" alt="Vultrix" width={40} height={40} className="rounded-lg" />
          <span className="text-lg font-semibold">Vultrix</span>
        </div>
        <h1 className="text-xl font-semibold">{title}</h1>
        {body && <p className="mt-3 text-sm text-zinc-600">{body}</p>}
        {showForm && (
          <>
            <p className="mt-3 text-sm text-zinc-600">
              You asked for a few emails with Vultrix tips and offers. You can unsubscribe any time.
            </p>
            <form action={confirmEmailOptIn} className="mt-6">
              <input type="hidden" name="l" value={params.l} />
              <input type="hidden" name="t" value={params.t} />
              <button
                type="submit"
                className="rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700"
              >
                Yes, send me emails
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
