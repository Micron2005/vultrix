import { APP_NAME, APP_OWNER_LINE } from "@/lib/branding";
import {
  GENERAL_PRICE_USD,
  PERSONAL_BASIC_PRICE_USD,
  PRICE_USD,
  TRIAL_DAYS,
} from "@/lib/billing";
import { MUSIC_ADDON_PRICE_USD } from "@/lib/musicAddon";
import { billingConfigured } from "@/lib/stripe";
import { normalizeReferralCode, sanitizeUtm, formatUtm } from "@/lib/referral";
import { findReferrer } from "@/lib/referralAccount";
import { SignupWizard, type SignupPreset } from "./SignupWizard";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  error?: string;
  canceled?: string;
  ref?: string;
  type?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}>;

function toPreset(value: string | undefined): SignupPreset {
  const v = value?.trim().toLowerCase();
  if (v === "auto" || v === "auto_shop" || v === "shop") return "auto";
  if (v === "business" || v === "personal") return v;
  return "";
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const { error, canceled } = sp;
  const available = billingConfigured();
  const referralCode = normalizeReferralCode(first(sp.ref));
  const referrer = referralCode ? await findReferrer(referralCode) : null;
  const utm = formatUtm(
    sanitizeUtm({
      source: first(sp.utm_source),
      medium: first(sp.utm_medium),
      campaign: first(sp.utm_campaign),
    }),
  );

  if (!available) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100 p-4">
        <div className="w-full max-w-md space-y-4">
          <div className="text-center">
            <div className="text-2xl font-bold tracking-tight text-zinc-900">
              {APP_NAME}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Sign-up isn&apos;t available yet. Please check back soon.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SignupWizard
      brand={APP_NAME}
      ownerLine={APP_OWNER_LINE}
      autoPrice={PRICE_USD}
      generalPrice={GENERAL_PRICE_USD}
      personalBasicPrice={PERSONAL_BASIC_PRICE_USD}
      musicAddonPrice={MUSIC_ADDON_PRICE_USD}
      trialDays={TRIAL_DAYS}
      error={error}
      canceled={canceled}
      referralCode={referralCode ?? ""}
      referrerName={referrer?.name ?? ""}
      utm={utm}
      preset={toPreset(first(sp.type))}
    />
  );
}
