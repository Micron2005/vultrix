import Link from "next/link";
import type { Metadata } from "next";
import {
  APP_NAME,
  APP_OWNER,
  APP_OWNER_LINE,
  LEGAL_CONTACT_EMAIL,
  LEGAL_GOVERNING_LAW,
  LEGAL_LAST_UPDATED,
  LEGAL_POSTAL_ADDRESS,
  LEGAL_VENUE,
} from "@/lib/branding";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Terms of Service — ${APP_NAME}`,
};

export default function TermsPage() {
  return (
    <main id="main" className="min-h-screen bg-zinc-100 px-4 py-10">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="text-center">
          <div className="text-2xl font-bold tracking-tight text-zinc-900">
            {APP_NAME}
          </div>
          <h1 className="mt-1 text-lg font-semibold text-zinc-800">
            Terms of Service
          </h1>
          <div className="text-xs text-zinc-500">
            Last updated: {LEGAL_LAST_UPDATED}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 space-y-5">
          <p>
            These Terms of Service (the &ldquo;Terms&rdquo;) govern your access
            to and use of {APP_NAME} (the &ldquo;Service&rdquo;), a shop
            management platform operated by {APP_OWNER} (&ldquo;{APP_OWNER}
            ,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;).
            By creating an account, accessing, or using the Service, you agree
            to be bound by these Terms. If you do not agree, do not use the
            Service.
          </p>

          <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-zinc-800">
            <strong>Please read Section 17 carefully.</strong> It requires
            most disputes to be resolved by individual arbitration rather than
            in court, and waives class actions and jury trials. You can opt out
            within 30 days of signing up.
          </p>

          <Section n="1" title="The Service">
            <p>
              {APP_NAME} provides software tools to help automotive and other
              small businesses manage customers, vehicles, repair orders,
              estimates, invoices, payments, inventory and related records. The
              Service is a software platform only. We are not a party to any
              transaction between you and your customers, we do not inspect,
              diagnose or repair vehicles, and we do not provide automotive,
              engineering, safety, financial, accounting, tax or legal advice.
            </p>
          </Section>

          <Section n="2" title="Eligibility and accounts">
            <p>
              You must be at least 18 years old and able to form a binding
              contract to use the Service. If you sign up for a business, you
              confirm you have authority to bind that business, and
              &ldquo;you&rdquo; includes that business. You are responsible for
              all activity under your account, for keeping login credentials
              secure, for the people you give access to (including technicians
              and staff), and for removing access when someone leaves. Notify us
              promptly of any unauthorized use.
            </p>
          </Section>

          <Section n="3" title="Free trial, automatic renewal and cancellation">
            <p>
              <strong>Free trial.</strong> New accounts may start with a free
              trial (currently 30 days). You need to enter a payment card to
              start the trial, but you are not charged until it ends. If you
              cancel before the trial ends, you are not charged. Accounts that
              started a trial without a card are not charged unless they add
              one; if none is added by the end of the trial, the account is
              paused until one is.
            </p>
            <p>
              <strong>Automatic renewal.</strong> If a card is on file when the
              trial ends, your subscription starts automatically and your card
              is charged the monthly price shown at sign-up and on your Billing
              page (currently $35/month for auto shops, $25/month for
              businesses and $15/month for solo/personal accounts, plus any
              add-ons you choose and any applicable tax). It then renews every
              month at that price, and your card is charged at the start of each
              monthly period, <strong>until you cancel</strong>.
            </p>
            <p>
              <strong>Reminders.</strong> We email the account&rsquo;s billing
              email before a free trial ends, saying the date, the price and how
              to cancel. If the price of your plan ever goes up, we email you at
              least 30 days before the new price applies, and you can cancel
              before it does.
            </p>
            <p>
              <strong>How to cancel.</strong> You can cancel online at any time,
              with no phone call or email needed: sign in, go to{" "}
              <Link href="/billing" className="underline">
                Billing
              </Link>
              , choose <em>Manage billing</em>, then <em>Cancel subscription</em>
              . You can also email{" "}
              <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="underline">
                {LEGAL_CONTACT_EMAIL}
              </a>{" "}
              and we will cancel for you. Cancellation stops future charges. You
              keep access until the end of the period you already paid for.
            </p>
            <p>
              <strong>Refunds.</strong> Monthly fees already charged are not
              refundable, except: (a) if you forgot to cancel and email us within
              7 days of your first paid charge after a free trial, we will refund
              that charge; (b) if we charged you in error; and (c) where the law
              requires a refund. We do not give credits for partly used months.
            </p>
            <p>
              <strong>Failed payments.</strong> If a payment fails, we and our
              processor may retry it. After a short grace period we may pause the
              account until payment is made. You remain responsible for amounts
              owed. Payments are processed by Stripe, and your card details are
              held by Stripe, not by us.
            </p>
          </Section>

          <Section n="4" title="Your data and responsibilities">
            <p>
              You keep ownership of the data you put into the Service (your
              &ldquo;Content&rdquo;), including your customer, vehicle and
              business records. You grant us a limited license to host, copy,
              process and transmit your Content only to operate, secure, support
              and improve the Service, and as described in our{" "}
              <Link href="/privacy" className="underline">
                Privacy Policy
              </Link>
              .
            </p>
            <p>
              You are solely responsible for your Content and your business,
              including: the accuracy of estimates, invoices, prices and
              records; the work you perform and its quality, safety and outcome;
              your relationships and disputes with your customers; getting your
              customers&rsquo; authorization for work (including any written
              estimate or authorization your state requires); collecting and
              paying taxes; and complying with all laws that apply to your
              business, including consumer-protection, automotive-repair,
              privacy and data-security laws. You are responsible for having
              the right to put your customers&rsquo; information into the
              Service.
            </p>
          </Section>

          <Section n="5" title="Messages you send to your customers">
            <p>
              The Service lets you send estimates, invoices, payment links,
              reminders and other messages to your customers by email, text
              message or link. You are the sender of those messages. You are
              responsible for having your customers&rsquo; consent where the law
              requires it (for example under the Telephone Consumer Protection
              Act for text messages, and CAN-SPAM for marketing email), for
              honoring opt-outs, and for the content of the messages. Do not use
              the Service to send marketing texts or bulk messages to people who
              have not agreed to receive them.
            </p>
          </Section>

          <Section n="6" title="Repair information, vehicle data and AI: informational only">
            <p className="font-medium text-zinc-800">
              Vehicle information in the Service is for general reference only.
              It is not a factory (OEM) repair procedure, service manual,
              wiring diagram or technical service bulletin, and it is not a
              substitute for the judgment of a qualified technician.
            </p>
            <p>
              This includes VIN and plate decoding, recall and complaint data
              (much of it from the U.S. National Highway Traffic Safety
              Administration), &ldquo;known fixes&rdquo;, fixes shared by other
              shops, parts and labor suggestions, inspection templates, service
              reminders, and anything produced by the built-in AI assistant or
              other AI features. This information can be incomplete, out of
              date or wrong, and AI output can be confidently incorrect. Always
              confirm specifications, torque values, procedures, fitment,
              recall status and safety steps with the vehicle manufacturer&rsquo;s
              official information before doing any work. Check open recalls
              at nhtsa.gov before releasing a vehicle.
            </p>
            <p>
              You, not {APP_OWNER}, decide what work to perform and how to
              perform it, and you are responsible for the safety of that work.
              We are not responsible for any diagnosis, repair, injury, death,
              property damage or vehicle damage resulting from using or relying
              on information in the Service.
            </p>
            <p>
              <strong>Shared fixes.</strong> If you choose to share fixes with
              other shops, you grant us a license to show that content,
              without your shop&rsquo;s customer information, to other users.
              Do not share anything you do not have the right to share.
            </p>
            <p>
              <strong>AI features.</strong> Some features send the text you enter
              to third-party AI providers (such as Anthropic or OpenAI) to
              generate a response. If you connect your own AI provider key, your
              use of that provider is also governed by its terms and billing.
              Do not enter information you do not want processed this way.
            </p>
          </Section>

          <Section n="7" title="Acceptable use">
            <p>
              You agree not to: use the Service for anything unlawful,
              fraudulent, deceptive or infringing; upload malicious code; probe,
              scan or test the Service&rsquo;s security without our written
              permission; try to access other accounts or data; interfere with
              or overload the Service; scrape, copy or resell the Service or
              its data; use it to build a competing product; or store or send
              content that violates others&rsquo; rights. We may suspend or
              terminate accounts that violate this section.
            </p>
          </Section>

          <Section n="8" title="Third-party services and trademarks">
            <p>
              The Service relies on third-party providers, including payment
              processing (Stripe), email delivery, hosting, AI providers and
              government data sources. Your use of those features may be subject
              to their terms, and we are not responsible for their acts,
              omissions, availability or content.
            </p>
            <p>
              Names of other companies and products, including Identifix and
              other shop software, are trademarks of their owners. {APP_NAME} is
              not affiliated with, endorsed by or sponsored by them. Any import
              tool for another product&rsquo;s exported files is provided for
              your convenience to move your own data.
            </p>
          </Section>

          <Section n="9" title="Our intellectual property and feedback">
            <p>
              The Service, its software, design and content (other than your
              Content) belong to {APP_OWNER} and its licensors. If you send us
              ideas or feedback, we may use them without any obligation to you.
            </p>
          </Section>

          <Section n="10" title="Beta and free features">
            <p>
              Features marked beta, preview or free, and demo accounts, are
              provided as is, may change or end at any time, and may have bugs.
            </p>
          </Section>

          <Section n="11" title="Disclaimer of warranties">
            <p className="font-medium text-zinc-800">
              THE SERVICE IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS
              AVAILABLE,&rdquo; WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS,
              IMPLIED, OR STATUTORY.
            </p>
            <p>
              To the fullest extent permitted by law, {APP_OWNER} disclaims all
              warranties, including implied warranties of merchantability,
              fitness for a particular purpose, title, accuracy and
              non-infringement. We do not warrant that the Service will be
              uninterrupted, secure, error-free or free of data loss, that
              vehicle, repair or AI information will be accurate or complete, or
              that the Service will meet your requirements or any legal
              requirement that applies to your business. Keep your own backups
              of important data (you can export it at any time).
            </p>
          </Section>

          <Section n="12" title="Limitation of liability">
            <p className="font-medium text-zinc-800">
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, {APP_OWNER.toUpperCase()}{" "}
              AND ITS OWNERS, OFFICERS, EMPLOYEES, CONTRACTORS AND SUPPLIERS WILL
              NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL,
              EXEMPLARY OR PUNITIVE DAMAGES, OR FOR ANY LOSS OF PROFITS, REVENUE,
              DATA, GOODWILL OR BUSINESS, OR FOR ANY VEHICLE DAMAGE, PROPERTY
              DAMAGE OR PERSONAL INJURY ARISING FROM WORK YOU PERFORM, ARISING
              OUT OF OR RELATED TO THE SERVICE OR THESE TERMS, EVEN IF ADVISED
              OF THE POSSIBILITY OF SUCH DAMAGES.
            </p>
            <p>
              Our total liability for all claims arising out of or related to
              the Service or these Terms will not exceed the greater of (a) the
              amount you paid us for the Service in the three (3) months before
              the event giving rise to the claim, or (b) one hundred U.S.
              dollars ($100). These limits apply to every theory of liability
              and even if a remedy fails of its essential purpose. Some places
              do not allow certain limitations; there, our liability is limited
              to the smallest amount the law permits. Nothing in these Terms
              limits liability that cannot be limited by law, such as for fraud
              or gross negligence.
            </p>
          </Section>

          <Section n="13" title="Indemnification">
            <p>
              You agree to defend, indemnify and hold harmless {APP_OWNER} and
              its owners, officers, employees and agents from any claims,
              damages, liabilities, losses, costs and expenses (including
              reasonable attorneys&rsquo; fees) arising out of or related to:
              your Content; your business, products, services and repair work;
              messages you send to your customers through the Service; your
              relationships or disputes with your customers; or your violation
              of these Terms or any law.
            </p>
          </Section>

          <Section n="14" title="Suspension, termination and your data">
            <p>
              You may cancel at any time (see Section 3). We may suspend or
              terminate your access for non-payment, violation of these Terms,
              security risk, or if required by law. Where reasonable we will
              tell you first. You can export your data from the Service at any
              time, and for at least 30 days after your subscription ends you
              can ask us for an export. After that we may delete your Content
              as described in our Privacy Policy. Sections that by their nature
              should survive (including payment obligations, Sections 6 and 11
              to 18) survive termination.
            </p>
          </Section>

          <Section n="15" title="Changes to the Service and these Terms">
            <p>
              We may change the Service and these Terms. For material changes to
              these Terms or to your price, we will notify you by email or in the
              app at least 30 days before they take effect (unless a change is
              required sooner by law or for security). If you do not agree, you
              may cancel before the change takes effect. Continued use after the
              effective date means you accept the change. Changes to Section 17
              will not apply to a dispute we already knew about.
            </p>
          </Section>

          <Section n="16" title="Governing law">
            <p>
              These Terms are governed by the laws of {LEGAL_GOVERNING_LAW} and
              applicable U.S. federal law (including the Federal Arbitration
              Act), without regard to conflict-of-laws rules. For any dispute
              that is not arbitrated, you and we agree to the exclusive
              jurisdiction and venue of {LEGAL_VENUE}.
            </p>
          </Section>

          <Section n="17" title="Disputes: informal resolution, arbitration and class-action waiver">
            <p>
              <strong>Talk to us first.</strong> Before filing any claim, you
              and we agree to try to resolve the dispute informally for at least
              30 days, starting when one side sends the other a written notice
              describing the dispute (yours to {LEGAL_CONTACT_EMAIL}; ours to
              your account email).
            </p>
            <p>
              <strong>Arbitration.</strong> If the dispute is not resolved, it
              will be decided by binding individual arbitration administered by
              the American Arbitration Association under its applicable rules
              (its Commercial Arbitration Rules for business customers, and its
              Consumer Arbitration Rules if you are an individual using the
              Service for personal purposes). The arbitration may be held by
              video or phone, or in Virginia, or in your home county if you are
              an individual. The arbitrator may award the same individual relief
              a court could. Judgment on the award may be entered in any court
              with jurisdiction.
            </p>
            <p>
              <strong>Exceptions.</strong> Either side may instead bring an
              individual claim in small-claims court, and either side may ask a
              court for an injunction to stop misuse of its intellectual property
              or unauthorized access to the Service.
            </p>
            <p className="font-medium text-zinc-800">
              CLASS-ACTION AND JURY WAIVER: YOU AND WE MAY BRING CLAIMS ONLY IN
              AN INDIVIDUAL CAPACITY, NOT AS A PLAINTIFF OR CLASS MEMBER IN ANY
              CLASS, COLLECTIVE, CONSOLIDATED OR REPRESENTATIVE PROCEEDING, AND
              YOU AND WE WAIVE ANY RIGHT TO A JURY TRIAL.
            </p>
            <p>
              If this class-action waiver is found unenforceable for a claim,
              that claim must be heard in court, not arbitration, and the rest
              of this Section still applies to other claims.
            </p>
            <p>
              <strong>Time limit.</strong> To the extent the law allows, any
              claim must be brought within one (1) year after it arises.
            </p>
            <p>
              <strong>Opt-out.</strong> You can opt out of this arbitration
              agreement by emailing {LEGAL_CONTACT_EMAIL} within 30 days after
              you first accept these Terms, with your name, business name and a
              statement that you opt out of arbitration. Opting out does not
              affect the rest of these Terms.
            </p>
          </Section>

          <Section n="18" title="General">
            <p>
              These Terms and the Privacy Policy are the entire agreement between
              you and us about the Service. If any part is unenforceable, the
              rest stays in effect. Our not enforcing a provision is not a
              waiver. You may not assign these Terms without our consent; we may
              assign them in connection with a merger, acquisition or sale of
              assets. Neither side is liable for delays caused by events beyond
              its reasonable control (such as outages of internet, hosting or
              payment providers, natural disasters or government action). Notices
              to you may be sent to your account email or shown in the app.
            </p>
          </Section>

          <Section n="19" title="Contact">
            <p>
              Questions about these Terms? Contact us at{" "}
              <a
                href={`mailto:${LEGAL_CONTACT_EMAIL}`}
                className="font-medium text-zinc-900 underline"
              >
                {LEGAL_CONTACT_EMAIL}
              </a>
              {LEGAL_POSTAL_ADDRESS ? <>, or by mail at {LEGAL_POSTAL_ADDRESS}</> : null}
              .
            </p>
          </Section>

          <p className="border-t border-zinc-200 pt-4 text-xs text-zinc-500">
            By using {APP_NAME}, you acknowledge that you have read, understood,
            and agree to these Terms of Service and our{" "}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs text-zinc-500">
          <Link href="/signup" className="font-medium text-zinc-700 underline">
            Back to sign-up
          </Link>
          <Link href="/privacy" className="font-medium text-zinc-700 underline">
            Privacy Policy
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
