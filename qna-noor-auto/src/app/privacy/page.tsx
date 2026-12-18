import Link from "next/link";
import type { Metadata } from "next";
import AnalyticsOptOutButton from "@/components/marketing/AnalyticsOptOutButton";
import {
  APP_NAME,
  APP_OWNER,
  APP_OWNER_LINE,
  LEGAL_CONTACT_EMAIL,
  LEGAL_GOVERNING_LAW,
  LEGAL_LAST_UPDATED,
  LEGAL_POSTAL_ADDRESS,
} from "@/lib/branding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Privacy Policy — ${APP_NAME}`,
};

export default function PrivacyPage() {
  return (
    <main id="main" className="min-h-screen bg-zinc-100 px-4 py-10">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="text-center">
          <div className="text-2xl font-bold tracking-tight text-zinc-900">
            {APP_NAME}
          </div>
          <h1 className="mt-1 text-lg font-semibold text-zinc-800">
            Privacy Policy
          </h1>
          <div className="text-xs text-zinc-500">
            Last updated: {LEGAL_LAST_UPDATED}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 space-y-5">
          <p>
            This Privacy Policy explains how {APP_OWNER} (&ldquo;{APP_OWNER},
            &rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;)
            handles information in connection with {APP_NAME} (the
            &ldquo;Service&rdquo;). By using the Service, you agree to this
            Policy and our{" "}
            <Link href="/terms" className="underline">
              Terms of Service
            </Link>
            .
          </p>

          <Section n="1" title="Information we collect">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Account information</strong>: your name, business name,
                username, email, phone number, and a securely hashed password.
              </li>
              <li>
                <strong>Business Data you enter</strong>: your customers (names,
                phone numbers, emails, addresses), their vehicles (VIN, plate,
                mileage), repair orders, estimates, invoices, signatures,
                photos, inventory, expenses and related records.
              </li>
              <li>
                <strong>Payment information</strong>: processed by Stripe. We
                never see or store full card numbers. We keep the subscription
                status and the last few digits Stripe shows us.
              </li>
              <li>
                <strong>Technical data</strong>: IP address, browser type, pages
                used, and security logs needed to run and protect the Service.
              </li>
              <li>
                <strong>Website analytics</strong>: on our public marketing pages
                only (not inside your account), we may use Google Analytics,
                which sets cookies. See Section 8.
              </li>
              <li>
                <strong>Contact and sales conversations</strong>: what you send
                through our contact form, email, the website sales chat, or the
                &ldquo;Talk to us&rdquo; voice assistant. The voice assistant is
                an AI; calls are recorded and transcribed, and you are told this
                before the call starts.
              </li>
            </ul>
          </Section>

          <Section n="2" title="How we use information">
            <p>
              We use information to provide, maintain, secure and improve the
              Service; process subscriptions and payments; send account,
              billing and security messages (including trial-ending reminders);
              provide support; prevent fraud and abuse; and comply with the law.
            </p>
            <p>
              <strong>We do not sell personal information</strong>, and we do
              not share it for cross-context behavioral advertising. We do not
              use your Business Data (or your customers&rsquo; information) for
              our own marketing, and we do not use it to train AI models.
            </p>
            <p>
              We send marketing emails only if you tick the box asking for them
              and confirm from the email we send you. Every marketing email has
              an unsubscribe link or opt-out, and we honor it promptly.
            </p>
          </Section>

          <Section n="3" title="Business Data and your role">
            <p>
              For information about your own customers, you are the business in
              control of that data (the &ldquo;controller&rdquo;), and we
              process it on your behalf only to provide the Service (as your
              &ldquo;processor&rdquo; or &ldquo;service provider&rdquo;). You are
              responsible for having the right to collect it and for answering
              your customers&rsquo; privacy requests; we will help you do that.
              If one of your customers contacts us directly, we will refer them
              to you.
            </p>
          </Section>

          <Section n="4" title="Service providers (subprocessors)">
            <p>
              We share information only with companies that help us run the
              Service, under contracts that limit their use of it, and only as
              needed for their job:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Vercel</strong> and its database partner (Neon Postgres):
                hosting and database storage, in the United States.
              </li>
              <li>
                <strong>Stripe</strong>: subscription billing and the online
                payments your customers make to you.
              </li>
              <li>
                <strong>Resend</strong>: delivery of account, billing and
                customer emails (such as invoices and reminders).
              </li>
              <li>
                <strong>Anthropic</strong> (and <strong>OpenAI</strong> if you
                connect your own key): AI features, including the in-app
                assistant and the website sales chat. Text you send to an AI
                feature is sent to that provider to produce a reply.
              </li>
              <li>
                <strong>ElevenLabs</strong>: the website &ldquo;Talk to us&rdquo;
                AI voice assistant, including call audio and transcripts.
              </li>
              <li>
                <strong>Google</strong>: website analytics (Google Analytics) on
                public pages, and our business email.
              </li>
              <li>
                <strong>NHTSA</strong> (U.S. government): VIN decoding and
                recall lookups. Only the VIN or vehicle details are sent, not
                your customer&rsquo;s name or contact details.
              </li>
            </ul>
            <p>
              We may also disclose information when required by law or valid
              legal process, to protect the rights, safety and security of{" "}
              {APP_OWNER}, our users or the public, and as part of a merger,
              acquisition or sale of assets (with notice to you). Each
              business&rsquo;s data is kept separate so one business cannot see
              another&rsquo;s data.
            </p>
          </Section>

          <Section n="5" title="Data retention and deletion">
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>While your account is open</strong>, we keep your
                Business Data so the Service works. Deleted repair orders go to
                trash, where you can restore or permanently delete them.
              </li>
              <li>
                <strong>After you cancel</strong>, we keep your data for up to 12
                months so you can come back or ask for an export, then delete
                or anonymize it, except as below.
              </li>
              <li>
                <strong>You can ask us to delete your account and data
                sooner</strong> by emailing {LEGAL_CONTACT_EMAIL} from your
                account email. We will confirm and complete it within 45 days.
              </li>
              <li>
                <strong>What we keep longer</strong>: billing and tax records
                (generally 7 years, as tax law requires), security logs (up to 1
                year), and backups kept by our hosting provider, which roll off on
                their normal schedule.
              </li>
              <li>
                <strong>Sales and contact conversations</strong> (contact form,
                sales chat, voice assistant transcripts) are kept up to 2 years
                unless you ask us to delete them sooner.
              </li>
            </ul>
          </Section>

          <Section n="6" title="Security">
            <p>
              We use reasonable administrative and technical safeguards,
              including encrypted connections (HTTPS), hashed passwords, encrypted
              storage of AI keys you give us, per-business data separation, role
              permissions for staff accounts, two-factor authentication for our
              admin access, and hard-to-guess, revocable links for customer
              estimates, invoices and payments. No system is perfectly secure.
              If we learn of a breach affecting your information, we will notify
              you without unreasonable delay and as the law requires. Keep your
              login private and remove access for staff who leave.
            </p>
          </Section>

          <Section n="7" title="Your privacy rights">
            <p>
              Depending on where you live (for example Virginia under the
              Consumer Data Protection Act, or California under the CCPA/CPRA),
              you may have the right to: know what personal information we have
              about you and get a copy; correct it; delete it; opt out of sale,
              &ldquo;sharing&rdquo; for targeted ads, and profiling (we do not do
              these); and not be treated differently for using your rights. We
              honor these requests for everyone, wherever you live.
            </p>
            <p>
              To make a request, email {LEGAL_CONTACT_EMAIL} with the subject
              &ldquo;Privacy request&rdquo;. We may need to confirm your identity.
              You may use an authorized agent. We respond within 45 days. If we
              deny your request, you can appeal by replying to our answer with
              the subject &ldquo;Appeal&rdquo;; we will answer the appeal within
              60 days, and if you are still not satisfied you can contact your
              state Attorney General (in Virginia,
              oag.state.va.us).
            </p>
            <p>
              If you are one of our users&rsquo; customers (for example, a shop
              that uses {APP_NAME} has your vehicle records), please contact that
              shop first; we will help them answer you.
            </p>
          </Section>

          <Section n="8" title="Cookies and analytics">
            <p>
              Inside the app we use only essential cookies (to keep you signed in
              and remember settings like dark mode). On our public website we may
              use Google Analytics cookies to understand how visitors find and use
              our pages. You can turn website analytics off with the &ldquo;Opt
              out&rdquo; button in the cookie notice on our site, in your
              browser&rsquo;s settings, or with Google&rsquo;s opt-out add-on.
              If your browser sends a Global Privacy Control or Do Not Track
              signal, we do not load Google Analytics for you.
            </p>
            <AnalyticsOptOutButton />
          </Section>

          <Section n="9" title="Children">
            <p>
              The Service is for businesses and adults and is not directed to
              children under 18. We do not knowingly collect information from
              children. If you think a child gave us information, contact us and
              we will delete it.
            </p>
          </Section>

          <Section n="10" title="Changes to this Policy">
            <p>
              We may update this Policy. We will revise the &ldquo;Last
              updated&rdquo; date above, and for material changes we will notify
              account holders by email or in the app before they take effect.
            </p>
          </Section>

          <Section n="11" title="Contact">
            <p>
              Questions about this Policy or your data? Contact us at{" "}
              <a
                href={`mailto:${LEGAL_CONTACT_EMAIL}`}
                className="font-medium text-zinc-900 underline"
              >
                {LEGAL_CONTACT_EMAIL}
              </a>
              {LEGAL_POSTAL_ADDRESS ? <>, or by mail at {LEGAL_POSTAL_ADDRESS}</> : null}
              . This Policy is governed by the laws of {LEGAL_GOVERNING_LAW}.
            </p>
          </Section>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs text-zinc-500">
          <Link href="/signup" className="font-medium text-zinc-700 underline">
            Back to sign-up
          </Link>
          <Link href="/terms" className="font-medium text-zinc-700 underline">
            Terms of Service
          </Link>
          <Link href="/accessibility" className="font-medium text-zinc-700 underline">
            Accessibility
          </Link>
        </div>
        <div className="text-center text-[11px] text-zinc-400">
          {APP_OWNER_LINE}
        </div>
      </div>
    </main>
  );
}

function Section({
  n,
  title,
  children,
}: {
  n: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-zinc-900">
        {n}. {title}
      </h2>
      {children}
    </section>
  );
}
