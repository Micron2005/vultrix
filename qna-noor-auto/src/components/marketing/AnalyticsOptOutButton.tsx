"use client";

import { useState } from "react";
import { ANALYTICS_CHOICE_COOKIE, gaMeasurementId } from "@/lib/siteAnalytics";

/** Turns website analytics off for this browser (used on the Privacy Policy). */
export default function AnalyticsOptOutButton() {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        document.cookie = `${ANALYTICS_CHOICE_COOKIE}=off; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax`;
        // Stop a tag already running on this page right away (Google's
        // documented opt-out flag), not only on the next page load.
        const id = gaMeasurementId();
        if (id) (window as unknown as Record<string, boolean>)[`ga-disable-${id}`] = true;
        setDone(true);
      }}
      className="rounded border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
    >
      {done ? "Website analytics turned off for this browser" : "Turn off website analytics"}
    </button>
  );
}
