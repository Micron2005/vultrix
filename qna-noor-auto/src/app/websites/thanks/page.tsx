import Link from "next/link";
import type { Metadata } from "next";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/branding";

export const metadata: Metadata = {
  title: `Thanks for your order | ${APP_NAME}`,
  robots: { index: false },
};

export default async function WebsiteThanksPage({
  searchParams,
}: {
  searchParams?: Promise<{ plan?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const promo = sp.plan === "promo";
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-20 text-center text-zinc-800">
      <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900">
        {promo ? "Request received" : "Thanks, you're all set"}
      </h1>
      <p className="mt-4 text-lg leading-relaxed">
        {promo
          ? "We'll look at your request and get back to you within 2 business days to confirm your free spot."
          : "Your payment went through. We'll email you within 1 business day about your photos and web address."}
      </p>
      <p className="mt-4 leading-relaxed">
        To send photos now, reply to our email or write to{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">
          {SUPPORT_EMAIL}
        </a>
        .
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-lg bg-zinc-900 px-5 py-3 font-semibold text-white hover:bg-zinc-700"
      >
        See what {APP_NAME} does
      </Link>
    </main>
  );
}
