import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getStripe, billingConfigured } from "@/lib/stripe";
import { applyAddCardSession } from "@/lib/addCard";

export const dynamic = "force-dynamic";

/** Return leg of the "Add a card" Checkout (setup mode). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const sessionId = url.searchParams.get("session_id");
  const user = await getCurrentUser();
  if (!user?.orgId) {
    return NextResponse.redirect(new URL("/login?next=/billing", url), {
      status: 303,
    });
  }
  const back = (qs: string) =>
    NextResponse.redirect(new URL(`/billing?${qs}`, url), { status: 303 });
  if (!sessionId || !billingConfigured()) return back("error=Card+not+saved.");

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    const result = await applyAddCardSession(session, user.orgId);
    if (!result.ok) return back("error=Card+not+saved.+Try+again.");
  } catch {
    return back("error=Card+not+saved.+Try+again.");
  }
  return back("plan_saved=Card+saved.+You%27re+all+set.");
}
