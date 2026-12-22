import Link from "next/link";
import type { Metadata } from "next";
import { APP_NAME, APP_OWNER, SUPPORT_EMAIL } from "@/lib/branding";
import {
  formatUsd,
  WEBSITE_FREE_SLOTS,
  WEBSITE_FREE_VULTRIX_MONTHS,
  WEBSITE_PRICE_CENTS,
  WEBSITE_TERMS_VERSION,
} from "@/lib/websiteOffer";

export const metadata: Metadata = {
  title: `Website service terms | ${APP_NAME}`,
  alternates: { canonical: "/websites/terms" },
};

type Section = { id?: string; title: string; items: string[] };

const price = formatUsd(WEBSITE_PRICE_CENTS);

const SECTIONS: Section[] = [
  {
    title: "1. What we build",
    items: [
      `${APP_OWNER} ("we") builds a one-page website for your business from the information and photos you give us, and hosts it. The website package costs ${price}, paid once, up front.`,
      "Included: design and build, your web address (domain) for the first year, hosting, a secure https connection, basic search setup, up to two rounds of changes before launch, and two small content updates per year after launch.",
      "Not included: online booking or ordering systems, paid advertising, logo design, copywriting beyond the basics, extra pages, or guaranteed search rankings. We can't promise any number of visitors or customers.",
    ],
  },
  {
    title: "2. Free year of Vultrix",
    items: [
      `Paid orders include ${WEBSITE_FREE_VULTRIX_MONTHS} months of ${APP_NAME} at no charge, starting when your ${APP_NAME} account is set up. There is no cash value and it can't be transferred.`,
      `We email you before the free period ends. If you don't want to keep ${APP_NAME}, cancel online before then and you won't be charged. Otherwise your monthly subscription starts at the end of the free period, and you can cancel online anytime. ${APP_NAME} itself is covered by the main Terms of Service.`,
    ],
  },
  {
    title: "3. Your web address and who pays for it",
    items: [
      "If you don't have a domain, we register one you approve, in your business's name, at a registrar that charges cost price. The first year is included.",
      "From the second year, the renewal (about $11 a year for a .com; some endings cost more) is paid by you, directly to the registrar or reimbursed to us at cost. If it isn't renewed, the address can lapse and the site stops showing at that address.",
      "If you already own a domain, you keep paying for it as you do today; you give us access to point it at the new site.",
      "You own the domain. On request we hand over its login and a copy of the site's files, at no charge, at any time.",
    ],
  },
  {
    title: "4. Hosting",
    items: [
      "We host the site on a reputable static hosting service at no ongoing charge to you for as long as we offer this service. If we ever stop, we give you at least 60 days' notice and a copy of your site so you can move it.",
    ],
  },
  {
    title: "5. Your content",
    items: [
      "You confirm you have the right to use every photo, logo and text you send us, and that your business details (services, prices, licenses, certifications) are accurate. Don't send photos of customers or their vehicles' license plates without their permission.",
      "You can ask us to remove anything at any time. We may refuse content that is unlawful, misleading or infringes someone else's rights.",
      "You let us show your finished site as an example of our work. Tell us if you'd rather we didn't.",
    ],
  },
  {
    title: "6. Timing, refunds and cancellation",
    items: [
      "We aim to send a preview within about 5 business days after we have your photos and details.",
      "Full refund if you cancel before we send the first preview. After the preview, the fee isn't refundable, but we keep working with you through the two rounds of changes.",
      `To cancel or ask anything, email ${SUPPORT_EMAIL}.`,
    ],
  },
  {
    id: "promotion",
    title: "7. Free website in exchange for promotion",
    items: [
      `We offer a limited number of free websites (currently ${WEBSITE_FREE_SLOTS}) to shops that agree to help promote ${APP_NAME}. Sections 1 and 3 to 6 apply, except there is no fee and no refund. It does not include the free year of ${APP_NAME}; the normal free trial applies.`,
      `In return, for 90 days after your site goes live, you agree to: (a) keep a small "Website by ${APP_NAME}" link at the bottom of your site; (b) display a ${APP_NAME} flyer or QR card we provide at your counter; and (c) make one post on a social account of your business about getting the website.`,
      `Disclosure (required by the FTC): whenever you post, talk or write about ${APP_NAME} publicly, you must clearly say that ${APP_NAME} built your website for free. For example: "${APP_NAME} built our website for free." Put it in the post itself, not only in a hashtag or a link, so people see it without clicking.`,
      `Reviews: you never have to write a review. We will not ask for, and you must not write, a positive review in exchange for the website. If you choose to review ${APP_NAME} anywhere, it must be your honest experience, and it must mention the free website. Many review sites (such as Google and Yelp) don't allow reviews given in return for something, so don't post a review there because of this offer.`,
      `Never post fake reviews, reviews by people who haven't used ${APP_NAME}, or anything you don't actually believe. Say only what is true about your own experience.`,
      `If the promotion steps aren't done within 30 days of launch, we may ask you to either complete them or pay ${price} to keep the site. Either way, your domain stays yours.`,
      "Free spots are offered first come, first served, and we may decline a request (for example, if the business isn't a fit). We'll tell you if all spots are taken.",
    ],
  },
  {
    title: "8. The fine print",
    items: [
      "The website is provided as is. Our total liability under these terms is limited to the amount you paid for the website package. Nothing here limits rights you have under law that can't be waived.",
      `These terms add to ${APP_NAME}'s Terms of Service, and the dispute terms there (including governing law and arbitration) apply to them.`,
    ],
  },
];

export default function WebsiteTermsPage() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-12 text-zinc-800">
      <Link href="/websites" className="text-sm text-zinc-500 hover:text-zinc-900">
        ← Back to the website offer
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-zinc-900">
        Website service terms
      </h1>
      <p className="mt-2 text-sm text-zinc-500">Version {WEBSITE_TERMS_VERSION}</p>
      {SECTIONS.map((s) => (
        <section key={s.title} id={s.id} className="mt-8 scroll-mt-16">
          <h2 className="text-xl font-bold text-zinc-900">{s.title}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
            {s.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-10 text-sm text-zinc-500">
        See also the{" "}
        <Link href="/terms" className="underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>
    </main>
  );
}
