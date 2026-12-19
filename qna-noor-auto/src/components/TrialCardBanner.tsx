import { startAddCard } from "@/app/billing/actions";

// Shown to owners/admins of an account whose free trial started without a
// card. Nothing is charged until the trial ends; this asks for the card that
// keeps the account running after that.
export function TrialCardBanner({
  trialEndsAt,
  pastDue,
}: {
  trialEndsAt: Date | null;
  pastDue: boolean;
}) {
  const ends = trialEndsAt
    ? trialEndsAt.toLocaleDateString("en-US", { month: "long", day: "numeric" })
    : null;
  const message = pastDue
    ? "Your free trial has ended. Add a card to keep using Vultrix."
    : ends
      ? `Your free trial runs until ${ends}. Add a card to keep your account after that. You won't be charged before then.`
      : "Add a card to keep your account after your free trial. You won't be charged before it ends.";
  return (
    <div
      role="region"
      aria-label="Free trial notice"
      data-testid="trial-card-banner"
      className={`no-print border-b px-4 py-2 sm:px-6 ${pastDue ? "border-red-200 bg-red-50" : "border-[var(--vx-accent-100)] bg-[var(--vx-accent-50)]"}`}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-zinc-900">{message}</p>
        <form action={startAddCard}>
          <button
            type="submit"
            data-testid="trial-card-banner-add"
            className="inline-flex h-9 items-center rounded-md bg-[var(--vx-accent-600)] px-3 text-sm font-medium text-white hover:bg-[var(--vx-accent-700)]"
          >
            Add a card
          </button>
        </form>
      </div>
    </div>
  );
}
