import Link from "next/link";
import type { Metadata } from "next";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/branding";
import { db } from "@/lib/db";
import {
  formatUsd,
  freeSlotsLeft,
  SLOT_HOLDING_STATUSES,
  WEBSITE_FREE_VULTRIX_MONTHS,
  WEBSITE_PRICE_CENTS,
} from "@/lib/websiteOffer";
import OrderForm from "./OrderForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `A website for your auto shop | ${APP_NAME}`,
  description: `We build a fast, phone-friendly website for your shop for ${formatUsd(WEBSITE_PRICE_CENTS)}, with the first year of hosting and domain and ${WEBSITE_FREE_VULTRIX_MONTHS} months of ${APP_NAME} free.`,
  alternates: { canonical: "/websites" },
};

const INCLUDED = [
  "A one-page site built for phones: services, hours, photos, map and a tap-to-call button",
  "Your own web address (domain) in your shop's name, first year included",
  "Hosting included, fast and secure (https)",
  "Set up so Google can find you: page titles, your address and hours marked up for search",
  "Two small updates a year (hours, prices, specials) at no charge",
  `${WEBSITE_FREE_VULTRIX_MONTHS} months of ${APP_NAME} free: repair orders, estimates customers approve by phone, inspections and online payments`,
];

const STEPS = [
  ["Order", "Fill in the form below. It takes about 5 minutes."],
  ["Send photos", "Shop front, bays, team, sign. Phone photos are fine."],
  ["Review", "You get a preview link within about 5 business days and up to two rounds of changes."],
  ["Go live", "We connect your web address and your site is up."],
];

async function slotsLeft(): Promise<number> {
  try {
    const taken = await db.websiteOrder.count({
      where: { plan: "PROMO", status: { in: SLOT_HOLDING_STATUSES } },
    });
    return freeSlotsLeft(taken);
  } catch {
    return 0;
  }
}

export default async function WebsitesPage({
  searchParams,
}: {
  searchParams?: Promise<{ plan?: string; canceled?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const left = await slotsLeft();
  const price = formatUsd(WEBSITE_PRICE_CENTS);

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <header className="border-b border-zinc-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            {APP_NAME}
          </Link>
          <a
            href="#order"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700"
          >
            Get my website
          </a>
        </div>
      </header>

      <main id="main">
        <section className="bg-zinc-50">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
            <div className="text-sm font-semibold uppercase tracking-wide text-amber-600">
              For auto shops without a website
            </div>
            <h1 className="mt-3 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
              Your shop&apos;s website, built for you. {price} once, plus a free
              year of {APP_NAME}.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600">
              Customers look you up on their phone before they call. We build a
              clean, fast site with your services, hours and photos, set up your
              web address, and host it. You send photos, we do the rest.
            </p>
            {left > 0 && (
              <p className="mt-4 max-w-2xl rounded-lg bg-amber-50 px-4 py-3 text-amber-900">
                <b>Free for {left} more shop{left === 1 ? "" : "s"}:</b> we&apos;ll
                build your website at no cost if you help spread the word about{" "}
                {APP_NAME}. See the{" "}
                <Link href="/websites/terms#promotion" className="underline">
                  promotion terms
                </Link>
                .
              </p>
            )}
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-10 px-4 py-14 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold">What you get for {price}</h2>
            <ul className="mt-4 space-y-3">
              {INCLUDED.map((item) => (
                <li key={item} className="flex gap-3">
                  <span aria-hidden className="mt-1 text-amber-600">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-zinc-600">
              After the first year, the web address renews at the registrar&apos;s
              cost (about $11 a year for a .com), billed to you directly, and you
              own it. Hosting stays free. {APP_NAME} continues at the normal price
              only if you choose to keep it; we email you before the free year
              ends.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-bold">How it works</h2>
            <ol className="mt-4 space-y-4">
              {STEPS.map(([title, body], i) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-zinc-900 text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <span>
                    <b>{title}.</b> {body}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="order" className="border-t border-zinc-200 bg-zinc-50">
          <div className="mx-auto max-w-2xl px-4 py-14">
            <h2 className="text-2xl font-bold">Order your website</h2>
            {sp.canceled && (
              <p className="mt-3 rounded-lg bg-zinc-100 px-3 py-2 text-sm">
                Payment was canceled. Nothing was charged. You can try again
                below.
              </p>
            )}
            <div className="mt-6">
              <OrderForm
                freeSlotsLeft={left}
                initialPlan={sp.plan === "free" ? "PROMO" : "PAID"}
              />
            </div>
            <p className="mt-6 text-center text-sm text-zinc-500">
              Questions? Email{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
