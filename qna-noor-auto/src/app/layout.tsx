import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { Nav } from "@/components/nav";
import { DemoBanner } from "@/components/DemoBanner";
import { TrialCardBanner } from "@/components/TrialCardBanner";
import { needsCardBanner } from "@/lib/trialCard";
import { getCurrentUser, canManageUsers } from "@/lib/session";
import { canViewFinancials } from "@/lib/permissions";
import { isDemoOrg } from "@/lib/demo";
import { APP_NAME } from "@/lib/branding";
import { siteUrl } from "@/lib/seoPages";
import { enabledFeatureSet } from "@/lib/features";
import { AssistantClient } from "@/app/assistant/AssistantClient";
import type { ThemeMode } from "@/components/ThemeToggle";
import { db } from "@/lib/db";
import {
  DEFAULT_APPEARANCE,
  appearanceCss,
  resolveAppearance,
} from "@/lib/appearance";
import {
  APPEARANCE_COOKIE,
  readAppearanceCookie,
} from "@/lib/appearanceCookie";
import { resolveNavLayout, salesCallsNavMode } from "@/lib/navLayout";
import GoogleAnalytics from "@/components/marketing/GoogleAnalytics";
import { googleSiteVerification, isAnalyticsPath } from "@/lib/siteAnalytics";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: `${APP_NAME}: auto repair shop software, invoicing and business tools`,
  description: `${APP_NAME} runs your auto repair shop or small business: estimates, repair orders, VIN lookup, inventory, invoices and online payments. Free trial, no contract.`,
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    url: "/",
    images: [{ url: "/brand/vultrix-app-icon.png" }],
  },
  twitter: { card: "summary" },
  verification: { google: googleSiteVerification() },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const pathname = (await headers()).get("x-pathname") ?? "";

  // Logged-out visitors — and anyone viewing the public /home landing page,
  // even while signed in — get full-bleed pages with no app chrome. This covers
  // the marketing landing page (homepage + /home), /login, /signup, the legal
  // pages, and the public customer portals — each renders its own full-screen
  // layout, so no sidebar/max-width wrapper here.
  if (
    !user ||
    pathname === "/unsubscribe" ||
    pathname === "/confirm-email" ||
    pathname === "/home" ||
    pathname === "/status" ||
    pathname.startsWith("/for/") ||
    pathname.startsWith("/b/") ||
      pathname === "/admin/landing/preview"
  ) {
    const darkLoggedOutPath = ["/login", "/signup", "/admin/login", "/status"].includes(
      pathname,
    );
    const publicTheme =
      pathname === "/unsubscribe"
        ? (await cookies()).get("vx-theme")?.value
        : undefined;
    const dark = pathname === "/unsubscribe"
      ? publicTheme === "dark"
      : darkLoggedOutPath;
    return (
      <html lang="en" className={dark ? "dark h-full" : "h-full"}>
        <body className="min-h-full bg-zinc-50 text-zinc-900 antialiased">
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-zinc-900 focus:shadow print:hidden">Skip to content</a>
          {children}
          {isAnalyticsPath(pathname) && <GoogleAnalytics />}
        </body>
      </html>
    );
  }

  const cookieStore = await cookies();
  const themeCookie = cookieStore.get("vx-theme")?.value;
  const theme: ThemeMode =
    themeCookie === "light" ||
    themeCookie === "dark" ||
    themeCookie === "system"
      ? themeCookie
      : "dark";
  const deviceAppearance = readAppearanceCookie(
    cookieStore.get(APPEARANCE_COOKIE)?.value,
  );
  const orgLabel = user.orgName ?? APP_NAME;
  const enabledFeatures = Array.from(enabledFeatureSet(user));
  const [appearanceRecord, organization] = await Promise.all([
    db.user.findUnique({
        where: { id: user.id },
        select: {
          uiPalette: true,
          uiAccent: true,
          uiScale: true,
          uiRadius: true,
          uiFont: true,
          navLayout: true,
        },
      }),
    user.orgId
      ? db.organization.findUnique({
          where: { id: user.orgId },
          select: {
            uiDefaults: true,
            navDefault: true,
            billingExempt: true,
            hasPaymentMethod: true,
            subscriptionStatus: true,
            trialEndsAt: true,
          },
        })
      : Promise.resolve(null),
  ]);
  const appearancePrefs = resolveAppearance(
    deviceAppearance ?? appearanceRecord,
    organization?.uiDefaults ?? DEFAULT_APPEARANCE,
  );
  const appearanceStyles = appearanceCss(appearancePrefs);
  const navLayout = resolveNavLayout(
    appearanceRecord?.navLayout,
    organization?.navDefault,
    {
      accountType: user.accountType,
      enabledFeatures,
    },
  );

  return (
    <html
      lang="en"
      className={theme === "dark" ? "dark h-full" : "h-full"}
      data-vx-theme="custom"
      suppressHydrationWarning={theme === "system"}
    >
      <head>
        {theme === "system" && (
          <script
            dangerouslySetInnerHTML={{
              __html:
                'if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.classList.add("dark");',
            }}
          />
        )}
        {appearanceStyles && (
          <style
            id="vx-appearance"
            dangerouslySetInnerHTML={{ __html: appearanceStyles }}
          />
        )}
      </head>
      <body className="min-h-full bg-zinc-50 text-zinc-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-zinc-900 focus:shadow print:hidden">Skip to content</a>
        <div
          className={
            navLayout.mode === "top"
              ? "flex min-h-screen flex-col"
              : "flex min-h-screen"
          }
        >
          <Nav
            orgLabel={orgLabel}
            username={user.username}
            canViewFinancials={canViewFinancials(user.role)}
            canManageUsers={canManageUsers(user.role)}
            isSuperadmin={user.role === "SUPERADMIN"}
            enabledFeatures={enabledFeatures}
            accountType={user.accountType}
            aiAssistantEnabled={user.aiAssistantEnabled}
            focusPacks={user.focusPacks}
            navLayout={appearanceRecord?.navLayout}
            navDefault={organization?.navDefault}
            mode={navLayout.mode}
            utilities={navLayout.utilities}
            salesCalls={salesCallsNavMode(
              user.salesCallsEnabled,
              canManageUsers(user.role),
            )}
          />
          <main id="main" className="flex-1 min-w-0 overflow-auto pt-14 lg:pt-0 print:pl-0">
            {isDemoOrg(user.orgId) && <DemoBanner />}
            {organization &&
              !isDemoOrg(user.orgId) &&
              (user.role === "OWNER" || user.role === "ADMIN") &&
              needsCardBanner(organization) && (
                <TrialCardBanner
                  trialEndsAt={organization.trialEndsAt}
                  pastDue={organization.subscriptionStatus !== "trialing"}
                />
              )}
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
              {children}
            </div>
          </main>
          {user.aiAssistantEnabled && (
            <AssistantClient
              floating
              assistantName={user.aiAssistantName}
              voiceIdentifier={user.aiAssistantVoice}
            />
          )}
        </div>
      </body>
    </html>
  );
}
