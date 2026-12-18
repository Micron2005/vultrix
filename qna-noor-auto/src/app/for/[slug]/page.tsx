import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/branding";
import { priceForAccount, TRIAL_DAYS } from "@/lib/billing";
import { findSeoPage, SEO_PAGES, siteUrl } from "@/lib/seoPages";
import VoiceAgentWidget from "@/components/marketing/VoiceAgentWidget";
import DemoVideos from "@/components/marketing/DemoVideos";

// Which demo video(s) to show on each /for page. Pages not listed (non-auto
// audiences) show none.
const DEMO_VIDEOS_FOR: Record<string, string[]> = {
  "auto-repair-shop-software": ["ro-to-paid", "inspection"],
  "identifix-alternative": ["ro-to-paid", "inspection"],
  "mechanic-invoice-app": ["ro-to-paid"],
  "repair-order-software": ["ro-to-paid"],
  "auto-repair-estimate-software": ["ro-to-paid", "inspection"],
  "digital-vehicle-inspection-software": ["inspection"],
  "mobile-mechanic-software": ["ro-to-paid"],
  "affordable-shop-management-software": ["ro-to-paid", "inspection"],
  "how-to-get-customer-approval-for-auto-repairs": ["inspection"],
  "how-to-get-paid-faster-auto-repair": ["ro-to-paid"],
  "how-to-switch-shop-management-software": ["ro-to-paid"],
  "how-to-choose-auto-repair-shop-software": ["ro-to-paid", "inspection"],
};

export function generateStaticParams() {
  return SEO_PAGES.map((page) => ({ slug: page.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const page = findSeoPage((await params).slug);
  if (!page) return {};
  const url = `/for/${page.slug}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    openGraph: { title: page.title, description: page.description, url },
  };
}

export default async function SeoLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const page = findSeoPage((await params).slug);
  if (!page) notFound();

  const price = priceForAccount(page.account, page.account !== "PERSONAL");
  const typeParam =
    page.account === "AUTO_SHOP"
      ? "type=auto&"
      : page.account === "BUSINESS"
        ? "type=business&"
        : "type=personal&";
  const signupHref = `/signup?${typeParam}utm_source=seo&utm_medium=organic&utm_campaign=${page.slug}`;
  const related = SEO_PAGES.filter((other) => other.slug !== page.slug);

  // Structured data so search engines can show price and FAQ rich results.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: APP_NAME,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: `${siteUrl()}/for/${page.slug}`,
      description: page.description,
      offers: {
        "@type": "Offer",
        price: String(price),
        priceCurrency: "USD",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
  ];

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <script
        type="application/ld+json"
        // JSON.stringify output from our own static copy; "<" is escaped so the
        // payload can never close the script tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <header className="border-b border-zinc-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            {APP_NAME}
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/login" className="text-zinc-600 hover:text-zinc-900">
              Log in
            </Link>
            <Link
              href={signupHref}
              className="rounded-lg bg-zinc-900 px-4 py-2 font-semibold text-white hover:bg-zinc-700"
            >
              Start free trial
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="bg-zinc-50">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:py-20">
            <div className="text-sm font-semibold uppercase tracking-wide text-amber-600">
              {page.kicker}
            </div>
            <h1 className="mt-3 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
              {page.h1}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600">
              {page.intro}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={signupHref}
                className="rounded-lg bg-zinc-900 px-6 py-3 text-base font-semibold text-white hover:bg-zinc-700"
              >
                Try it free for {TRIAL_DAYS} days
              </Link>
              <Link
                href="/demo"
                className="rounded-lg border border-zinc-300 px-6 py-3 text-base font-semibold hover:bg-zinc-100"
              >
                Open the live demo
              </Link>
            </div>
            <p className="mt-4 text-sm text-zinc-500">
              ${price}/month after the trial. No contract, cancel any time.
            </p>
          </div>
        </section>

        {DEMO_VIDEOS_FOR[page.slug] ? (
          <DemoVideos
            ids={DEMO_VIDEOS_FOR[page.slug]}
            title="Watch it in 20 seconds"
            className="bg-white"
          />
        ) : null}

        <section className="mx-auto max-w-5xl px-4 py-14">
          <h2 className="text-2xl font-bold tracking-tight">Sound familiar?</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {page.pains.map((pain) => (
              <li
                key={pain}
                className="rounded-lg border border-zinc-200 bg-white p-4 text-zinc-700"
              >
                {pain}
              </li>
            ))}
          </ul>
        </section>

        {page.steps && page.steps.length > 0 && (
          <section className="mx-auto max-w-3xl px-4 pb-14">
            <h2 className="text-2xl font-bold tracking-tight">Step by step</h2>
            <ol className="mt-6 space-y-5">
              {page.steps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400 font-bold text-zinc-900">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold">{step.title}</h3>
                    <p className="mt-1 text-zinc-600">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="border-t border-zinc-200 bg-zinc-50">
          <div className="mx-auto max-w-5xl px-4 py-14">
            <h2 className="text-2xl font-bold tracking-tight">
              What {APP_NAME} does for you
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {page.features.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-xl border border-zinc-200 bg-white p-5"
                >
                  <h3 className="font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-14">
          <h2 className="text-2xl font-bold tracking-tight">Questions</h2>
          <dl className="mt-6 space-y-5">
            {page.faqs.map((faq) => (
              <div key={faq.q}>
                <dt className="font-semibold">{faq.q}</dt>
                <dd className="mt-1 text-zinc-600">{faq.a}</dd>
              </div>
            ))}
          </dl>
          {page.disclaimer && (
            <p className="mt-10 text-xs leading-relaxed text-zinc-400">
              {page.disclaimer}
            </p>
          )}
        </section>

        <section className="bg-zinc-900 text-white">
          <div className="mx-auto max-w-5xl px-4 py-14 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight">
              Start your {TRIAL_DAYS}-day free trial
            </h2>
            <p className="mt-3 text-zinc-300">
              ${price}/month after that. Questions? Email{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
            <Link
              href={signupHref}
              className="mt-6 inline-block rounded-lg bg-amber-400 px-6 py-3 font-semibold text-zinc-900 hover:bg-amber-300"
            >
              Get started
            </Link>
          </div>
        </section>
      </main>
      <VoiceAgentWidget />

      <footer className="border-t border-zinc-200">
        <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-zinc-500">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {related.map((other) => (
              <Link
                key={other.slug}
                href={`/for/${other.slug}`}
                className="hover:text-zinc-900"
              >
                {other.kicker}
              </Link>
            ))}
          </div>
          <div className="mt-4 flex gap-4">
            <Link href="/terms" className="hover:text-zinc-900">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-zinc-900">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
