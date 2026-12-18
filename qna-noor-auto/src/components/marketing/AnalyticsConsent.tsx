"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { ANALYTICS_CHOICE_COOKIE, analyticsAllowed } from "@/lib/siteAnalytics";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

function readChoice(): string | null {
  const match = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${ANALYTICS_CHOICE_COOKIE}=`));
  return match ? decodeURIComponent(match.split("=")[1] ?? "") : null;
}

function saveChoice(value: "ok" | "off") {
  document.cookie = `${ANALYTICS_CHOICE_COOKIE}=${value}; Max-Age=${YEAR_SECONDS}; Path=/; SameSite=Lax`;
}

/**
 * Cookie notice plus the GA4 tag. GA loads only when the visitor has no
 * Global Privacy Control / Do Not Track signal and has not opted out. The
 * notice shows until they pick "OK" or "Opt out".
 */
export default function AnalyticsConsent({ measurementId }: { measurementId: string }) {
  const [state, setState] = useState<{ load: boolean; ask: boolean } | null>(null);

  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    const choice = readChoice();
    const allowed = analyticsAllowed({
      globalPrivacyControl: nav.globalPrivacyControl ?? null,
      doNotTrack: nav.doNotTrack ?? null,
      choice,
    });
    // Reading browser-only signals has to happen after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ load: allowed, ask: allowed && choice === null });
  }, []);

  if (!state) return null;

  return (
    <>
      {state.load && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${measurementId}');`}
          </Script>
        </>
      )}
      {state.ask && (
        <div
          role="region"
          aria-label="Cookie notice"
          className="fixed inset-x-2 bottom-2 z-50 mx-auto flex max-w-xl flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-3 text-xs text-zinc-700 shadow-lg sm:flex-row sm:items-center print:hidden"
        >
          <p className="flex-1">
            We use cookies for basic website analytics (Google Analytics). No ads,
            and we don&apos;t sell your data.{" "}
            <a href="/privacy" className="font-medium text-zinc-900 underline">
              Privacy Policy
            </a>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                saveChoice("off");
                window.location.reload();
              }}
              className="rounded border border-zinc-300 px-3 py-1.5 font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Opt out
            </button>
            <button
              type="button"
              onClick={() => {
                saveChoice("ok");
                setState({ load: true, ask: false });
              }}
              className="rounded bg-zinc-900 px-3 py-1.5 font-medium text-white hover:bg-zinc-800"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </>
  );
}
