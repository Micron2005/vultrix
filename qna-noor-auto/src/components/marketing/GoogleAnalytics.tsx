import { gaMeasurementId } from "@/lib/siteAnalytics";
import AnalyticsConsent from "./AnalyticsConsent";

/**
 * GA4 tag and cookie notice for public pages. Renders nothing unless
 * NEXT_PUBLIC_GA_MEASUREMENT_ID is set. The tag itself loads client-side only
 * for visitors without a privacy signal or opt-out (see AnalyticsConsent).
 */
export default function GoogleAnalytics() {
  const id = gaMeasurementId();
  if (!id) return null;
  return <AnalyticsConsent measurementId={id} />;
}
