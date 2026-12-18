import Link from "next/link";
import type { Metadata } from "next";
import {
  APP_NAME,
  APP_OWNER_LINE,
  LEGAL_CONTACT_EMAIL,
  LEGAL_LAST_UPDATED,
} from "@/lib/branding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Accessibility — ${APP_NAME}`,
};

export default function AccessibilityPage() {
  return (
    <main id="main" className="min-h-screen bg-zinc-100 px-4 py-10">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="text-center">
          <div className="text-2xl font-bold tracking-tight text-zinc-900">
            {APP_NAME}
          </div>
          <h1 className="mt-1 text-lg font-semibold text-zinc-800">
            Accessibility statement
          </h1>
          <div className="text-xs text-zinc-600">
            Last updated: {LEGAL_LAST_UPDATED}
          </div>
        </div>

        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700">
          <p>
            We want everyone, including people with disabilities, to be able to
            use the {APP_NAME} website and app. We aim to meet the Web Content
            Accessibility Guidelines (WCAG) 2.1 at level AA.
          </p>
          <h2 className="text-sm font-semibold text-zinc-900">What we do</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Pages use real headings, labels and buttons so screen readers can follow them.</li>
            <li>Everything can be reached with a keyboard, with a &ldquo;Skip to content&rdquo; link.</li>
            <li>Text and controls are sized and colored for readability, and the app has a dark mode.</li>
            <li>Demo videos are short and silent-friendly, and the voice assistant can switch to text chat.</li>
            <li>We check new pages for accessibility as we build them.</li>
          </ul>
          <h2 className="text-sm font-semibold text-zinc-900">Known limits</h2>
          <p>
            Some parts of the site come from other companies, such as Stripe&rsquo;s
            payment pages and the voice assistant widget. We choose providers that
            work on accessibility, but we do not control their pages.
          </p>
          <h2 className="text-sm font-semibold text-zinc-900">Tell us about a problem</h2>
          <p>
            If something is hard to use, email{" "}
            <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-medium text-zinc-900 underline">
              {LEGAL_CONTACT_EMAIL}
            </a>{" "}
            with the subject &ldquo;Accessibility&rdquo; and the page you were on.
            We will reply within 2 business days and help you get what you need
            another way while we fix it.
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs text-zinc-600">
          <Link href="/" className="font-medium text-zinc-700 underline">
            Home
          </Link>
          <Link href="/terms" className="font-medium text-zinc-700 underline">
            Terms of Service
          </Link>
          <Link href="/privacy" className="font-medium text-zinc-700 underline">
            Privacy Policy
          </Link>
        </div>
        <div className="text-center text-[11px] text-zinc-600">{APP_OWNER_LINE}</div>
      </div>
    </main>
  );
}
