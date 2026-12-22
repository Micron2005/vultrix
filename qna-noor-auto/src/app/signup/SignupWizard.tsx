"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { startSignup } from "./actions";
import { sanitizeFeatureKeys } from "@/lib/features";
import { FOCUS_PACKS, normalizeFocusPacks, type FocusPackId } from "@/lib/focusPacks";
import { VultrixMark } from "@/components/VultrixMark";
import { HEARD_ABOUT_OPTIONS, sanitizeHeardAbout } from "@/lib/referral";

type SignupWizardProps = {
  brand: string;
  ownerLine: string;
  autoPrice: number;
  generalPrice: number;
  personalBasicPrice: number;
  musicAddonPrice: number;
  trialDays: number;
  error?: string;
  canceled?: string;
  /** Normalized ?ref= code from the signup link ("" when none). */
  referralCode: string;
  /** The referring account's name when the code matched one. */
  referrerName: string;
  /** utm tags from the signup link, "source / medium / campaign". */
  utm: string;
  /**
   * ?type= from the link. "auto" skips the Business/Personal and industry
   * questions so an auto shop goes straight from its details to payment.
   */
  preset?: SignupPreset;
};


/** The day the free trial ends (and the card is first charged), e.g. "January 21, 2027". */
function trialEndLabel(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export type SignupPreset = "auto" | "business" | "personal" | "";

type AccountPath = "business" | "personal";
type Industry = "auto" | "other" | "";
type InvoiceChoice = "yes" | "no" | "";

type PersistedSignupWizard = {
  step: number;
  path: AccountPath | "";
  industry: Industry;
  invoiceChoice: InvoiceChoice;
  firstName: string;
  lastName: string;
  businessName: string;
  email: string;
  phone: string;
  username: string;
  agreed: boolean;
  focusPacks?: FocusPackId[];
  heardAbout?: string;
  heardAboutDetail?: string;
  referralCode?: string;
  utm?: string;
};

const SIGNUP_STORAGE_KEY = "vultrix_signup_wizard_v1";
const inputClass =
  "mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400";
const primaryButtonClass =
  "w-full rounded-md bg-[var(--vx-accent-600)] py-2 text-sm font-medium text-[var(--vx-accent-fg)] hover:bg-[var(--vx-accent-700)] disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50";

export function SignupWizard({
  brand,
  ownerLine,
  autoPrice,
  generalPrice,
  personalBasicPrice,
  musicAddonPrice,
  trialDays,
  error,
  canceled,
  referralCode: referralCodeProp,
  referrerName,
  utm: utmProp,
  preset = "",
}: SignupWizardProps) {
  const [step, setStep] = useState(preset ? 2 : 1);
  const [path, setPath] = useState<AccountPath | "">(
    preset === "personal" ? "personal" : preset ? "business" : "",
  );
  const [industry, setIndustry] = useState<Industry>(
    preset === "auto" ? "auto" : preset === "business" ? "other" : "",
  );
  const autoShortcut = preset === "auto";
  const [invoiceChoice, setInvoiceChoice] = useState<"yes" | "no" | "">("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [focusPacks, setFocusPacks] = useState<FocusPackId[]>([]);
  const [timezone, setTimezone] = useState("");
  const [stepError, setStepError] = useState("");
  const [heardAbout, setHeardAbout] = useState(
    referralCodeProp ? "referral" : "",
  );
  const [heardAboutDetail, setHeardAboutDetail] = useState(
    referrerName,
  );
  // The link's ref/utm win; otherwise keep what this tab saw first (an error
  // redirect back to /signup drops the query string).
  const [referralCode, setReferralCode] = useState(referralCodeProp);
  const [utm, setUtm] = useState(utmProp);

  useEffect(() => {
    let browserTimezone = "";
    try {
      browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch {
      browserTimezone = "";
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTimezone(browserTimezone);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.sessionStorage.getItem(SIGNUP_STORAGE_KEY);
      if (!stored) return;
      const parsed: unknown = JSON.parse(stored);
      if (!parsed || typeof parsed !== "object") return;
      const saved = parsed as Partial<PersistedSignupWizard>;

      queueMicrotask(() => {
        if (
          typeof saved.step === "number" &&
          Number.isInteger(saved.step) &&
          saved.step >= 1 &&
          saved.step <= 4
        ) {
          // The password is intentionally NOT persisted (security). Steps 3+
          // gate "Continue to payment" on a valid password, so restoring past
          // the contact step (2) would leave that button permanently disabled
          // with no way forward. Cap the restored step at 2 — every other field
          // and choice is restored below, so the customer only re-enters their
          // password and breezes through the rest.
          if (!preset) setStep(Math.min(saved.step, 2));
        }
        // A ?type= link decides the account type; don't let an older tab's
        // saved choice override it.
        if (!preset && (saved.path === "business" || saved.path === "personal")) {
          setPath(saved.path);
        }
        if (!preset && (saved.industry === "auto" || saved.industry === "other")) {
          setIndustry(saved.industry);
        }
        if (saved.invoiceChoice === "yes" || saved.invoiceChoice === "no") {
          setInvoiceChoice(saved.invoiceChoice);
        }
        if (typeof saved.firstName === "string") setFirstName(saved.firstName);
        if (typeof saved.lastName === "string") setLastName(saved.lastName);
        if (typeof saved.businessName === "string") {
          setBusinessName(saved.businessName);
        }
        if (typeof saved.email === "string") setEmail(saved.email);
        if (typeof saved.phone === "string") setPhone(saved.phone);
        if (typeof saved.username === "string") setUsername(saved.username);
        if (typeof saved.agreed === "boolean") setAgreed(saved.agreed);
        setFocusPacks(normalizeFocusPacks(saved.focusPacks));
        if (!referralCodeProp) {
          const savedHeard = sanitizeHeardAbout(saved.heardAbout);
          if (savedHeard) setHeardAbout(savedHeard);
          if (typeof saved.heardAboutDetail === "string") {
            setHeardAboutDetail(saved.heardAboutDetail);
          }
          if (typeof saved.referralCode === "string") {
            setReferralCode(saved.referralCode);
          }
        }
        if (!utmProp && typeof saved.utm === "string") setUtm(saved.utm);
      });
    } catch {
      return;
    }
  }, [referralCodeProp, utmProp, preset]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const persisted: PersistedSignupWizard = {
      step,
      path,
      industry,
      invoiceChoice,
      firstName,
      lastName,
      businessName,
      email,
      phone,
      username,
      agreed,
      focusPacks,
      heardAbout,
      heardAboutDetail,
      referralCode,
      utm,
    };
    try {
      window.sessionStorage.setItem(
        SIGNUP_STORAGE_KEY,
        JSON.stringify(persisted),
      );
    } catch {
      return;
    }
  }, [
    step,
    path,
    industry,
    invoiceChoice,
    firstName,
    lastName,
    businessName,
    email,
    phone,
    username,
    agreed,
    focusPacks,
    heardAbout,
    heardAboutDetail,
    referralCode,
    utm,
  ]);

  const accountType =
    path === "personal"
      ? "PERSONAL"
      : industry === "other"
        ? "BUSINESS"
        : "AUTO_SHOP";
  const finalFeatures = sanitizeFeatureKeys(
    accountType,
    invoiceChoice === "yes" ? ["invoices"] : [],
  );
  const monthlyPrice =
    accountType === "AUTO_SHOP"
      ? autoPrice
      : accountType === "BUSINESS"
        ? generalPrice
        : invoiceChoice === "yes"
          ? generalPrice
          : invoiceChoice === "no"
            ? personalBasicPrice
            : null;
  const displayName =
    path === "personal" ? `${firstName} ${lastName}`.trim() : businessName.trim();
  const contactIsValid = Boolean(
    firstName.trim() &&
      lastName.trim() &&
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) &&
      (path === "personal" || businessName.trim()) &&
      /^[a-z0-9._-]{3,}$/i.test(username.trim()) &&
      password.length >= 6 &&
      agreed,
  );

  function next() {
    setStepError("");
    if (step === 1) {
      if (!path) setStepError("Choose Business or Personal to continue.");
      else setStep(2);
      return;
    }
    if (step === 2) {
      if (!contactIsValid) {
        setStepError(
          "Complete the required fields, agree to the Terms, and check your username and password.",
        );
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!industry) setStepError("Choose the option that best describes you.");
      else if (path === "personal") setStep(4);
      return;
    }
    if (step === 4) {
      if (!invoiceChoice) setStepError("Choose yes or no to continue.");
      return;
    }
  }

  function back() {
    setStepError("");
    if (step === 4) setStep(3);
    else if (step === 3) setStep(2);
    else if (step === 2 && !autoShortcut) setStep(1);
  }

  function setInvoices(value: "yes" | "no") {
    setInvoiceChoice(value);
  }

  function toggleFocusPack(id: FocusPackId) {
    setFocusPacks((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center">
          <VultrixMark tile className="mx-auto h-12 w-12" />
          <div className="text-2xl font-bold tracking-tight text-zinc-900">
            {brand}
          </div>
          <div className="text-xs text-zinc-500">
            {monthlyPrice === null
              ? `$${personalBasicPrice}–$${generalPrice}/month base for personal accounts`
              : `$${monthlyPrice}/month`}
            {accountType === "AUTO_SHOP" && " for auto shops"}
            {accountType === "BUSINESS" && " for business accounts"}
            {accountType === "PERSONAL" &&
              invoiceChoice === "yes" &&
              " for personal accounts with invoices"}
            {accountType === "PERSONAL" &&
              invoiceChoice === "no" &&
              " for personal accounts without invoices"}
            {trialDays > 0 ? ` · ${trialDays}-day free trial` : ""}
          </div>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                {autoShortcut ? "Auto repair shop" : `Step ${step}`}
              </div>
              <h1 className="mt-1 text-lg font-semibold text-zinc-900">
                {step === 1 && `What are you using ${brand} for?`}
                {step === 2 &&
                  (autoShortcut
                    ? "Start your free trial"
                    : "Tell us about yourself")}
                {step === 3 &&
                  (path === "personal"
                    ? "What do you do?"
                    : "What kind of business is this?")}
                {step === 4 && "Do you need to create invoices?"}
              </h1>
            </div>
            {!autoShortcut && (
              <div className="text-xs text-zinc-400">1–4</div>
            )}
          </div>

          {referrerName && (
            <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
              {referrerName} sent you. Welcome!
              {trialDays > 0 ? ` Your first ${trialDays} days are free.` : ""}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              {(["business", "personal"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPath(value)}
                  className={`w-full rounded-lg border p-4 text-left ${
                    path === value
                      ? "border-zinc-900 bg-zinc-50"
                      : "border-zinc-200 hover:border-zinc-400"
                  }`}
                >
                  <div className="font-medium capitalize text-zinc-900">
                    {value}
                  </div>
                  <div className="mt-1 text-sm text-zinc-500">
                    {value === "business"
                      ? "Manage customers, invoices, and business operations."
                      : "Keep a simple workspace for your personal projects."}
                  </div>
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-medium text-zinc-700">
                    First name
                  </span>
                  <input
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    autoFocus
                    autoComplete="given-name"
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-zinc-700">
                    Last name
                  </span>
                  <input
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    autoComplete="family-name"
                    className={inputClass}
                  />
                </label>
              </div>
              {path === "business" && (
                <label className="block">
                  <span className="text-sm font-medium text-zinc-700">
                    {autoShortcut ? "Shop name" : "Business name"}
                  </span>
                  <input
                    value={businessName}
                    onChange={(event) => setBusinessName(event.target.value)}
                    autoComplete="organization"
                    placeholder="e.g. Drive Nation Auto"
                    className={inputClass}
                  />
                </label>
              )}
              <label className="block">
                <span className="text-sm font-medium text-zinc-700">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoCapitalize="none"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-zinc-700">
                  Phone <span className="font-normal text-zinc-400">(optional)</span>
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-zinc-700">
                  How did you hear about us?{" "}
                  <span className="font-normal text-zinc-400">(optional)</span>
                </span>
                <select
                  value={heardAbout}
                  onChange={(event) => setHeardAbout(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Choose one</option>
                  {HEARD_ABOUT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              {heardAbout && (
                <label className="block">
                  <span className="text-sm font-medium text-zinc-700">
                    {heardAbout === "referral"
                      ? "Who sent you?"
                      : heardAbout === "call"
                        ? "Who called you?"
                        : "Tell us a bit more"}{" "}
                    <span className="font-normal text-zinc-400">(optional)</span>
                  </span>
                  <input
                    value={heardAboutDetail}
                    onChange={(event) => setHeardAboutDetail(event.target.value)}
                    maxLength={120}
                    placeholder={
                      heardAbout === "referral"
                        ? "Shop or person's name"
                        : "e.g. which group, video, or site"
                    }
                    className={inputClass}
                  />
                </label>
              )}
              <label className="block">
                <span className="text-sm font-medium text-zinc-700">
                  Choose a username
                </span>
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoCapitalize="none"
                  autoComplete="username"
                  placeholder="e.g. drivenation"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-zinc-700">
                  Choose a password
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  className={inputClass}
                />
              </label>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.target.checked)}
                  className="mt-0.5 rounded border-zinc-300"
                />
                <span className="text-xs text-zinc-600">
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-medium text-zinc-700 underline"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-medium text-zinc-700 underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              <p className="rounded-md border border-zinc-200 bg-zinc-50 p-2 text-[11px] leading-relaxed text-zinc-600">
                <strong className="text-zinc-800">How billing works:</strong>{" "}
                {trialDays > 0 ? (
                  <>
                    {`Your first ${trialDays} days are free. You enter a card to start, but nothing is charged today. Your card is first charged on `}
                    {/* Date depends on the visitor's clock; server and client can differ by a day. */}
                    <strong suppressHydrationWarning>{trialEndLabel(trialDays)}</strong>
                    {", when the trial ends, at "}
                  </>
                ) : (
                  "Your subscription starts today at "
                )}
                {path === "business" && !industry
                  ? `$${generalPrice}/month, or $${autoPrice}/month for auto businesses (you pick your industry next)`
                  : monthlyPrice === null
                    ? `$${personalBasicPrice}–$${generalPrice}/month (depending on your plan)`
                    : `$${monthlyPrice}/month`}{" "}
                plus any applicable tax, and renews every month until you cancel.
                {trialDays > 0
                  ? " We email you 7 days before the trial ends. Cancel before then and you are never charged."
                  : ""}{" "}
                Cancel online anytime in Billing, no call needed. By agreeing,
                you also agree to individual arbitration (see Terms, Section 17).
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-sm text-zinc-600">
                {path === "personal"
                  ? "Do you work in automotive repair?"
                  : "This helps us set up the right dashboard for your work."}
              </p>
              {(["auto", "other"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setIndustry(value)}
                  className={`w-full rounded-lg border p-4 text-left ${
                    industry === value
                      ? "border-zinc-900 bg-zinc-50"
                      : "border-zinc-200 hover:border-zinc-400"
                  }`}
                >
                  <div className="font-medium text-zinc-900">
                    {value === "auto"
                      ? "Yes — automotive repair"
                      : path === "personal"
                        ? "No — something else"
                        : "Something else"}
                  </div>
                  <div className="mt-1 text-sm text-zinc-500">
                    {value === "auto"
                      ? "Repair orders, vehicles, technicians, parts, and more."
                      : path === "personal"
                        ? "Use the general workspace for your own work and projects."
                        : "Choose the business tools that fit your workflow."}
                  </div>
                </button>
              ))}
              {path === "personal" && (
                <div className="space-y-3 border-t border-zinc-200 pt-4">
                  <div>
                    <p className="text-sm font-medium text-zinc-800">
                      What are you focusing on?
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Optional — choose any that fit and you can change them later.
                    </p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {FOCUS_PACKS.map((pack) => (
                      <label
                        key={pack.id}
                        className={`rounded-lg border p-3 text-left ${
                          focusPacks.includes(pack.id)
                            ? "border-zinc-900 bg-zinc-50"
                            : "border-zinc-200 hover:border-zinc-400"
                        }`}
                      >
                        <span className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={focusPacks.includes(pack.id)}
                            onChange={() => toggleFocusPack(pack.id)}
                            className="mt-0.5 h-4 w-4 rounded border-zinc-300"
                          />
                          <span className="font-medium text-zinc-900">
                            {pack.label}
                            {pack.id === "music" &&
                              ` · + Music add-on $${musicAddonPrice}/month after trial`}
                          </span>
                        </span>
                        <div className="mt-1 text-xs text-zinc-500">{pack.blurb}</div>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <p className="text-sm text-zinc-600">
                You can change this choice later from Billing.
              </p>
              {(["yes", "no"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setInvoices(value)}
                  className={`w-full rounded-lg border p-4 text-left ${
                    invoiceChoice === value
                      ? "border-zinc-900 bg-zinc-50"
                      : "border-zinc-200 hover:border-zinc-400"
                  }`}
                >
                  <div className="font-medium text-zinc-900">
                    {value === "yes" ? "Yes" : "No"}
                  </div>
                  <div className="mt-1 text-sm text-zinc-500">
                    {value === "yes"
                      ? "I need to create and manage invoices."
                      : "I do not need invoicing right now."}
                  </div>
                </button>
              ))}
            </div>
          )}

          {step === 4 && (
            <div>
              <p className="rounded-md bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
                This account is billed at $
                {invoiceChoice === "yes" ? generalPrice : personalBasicPrice}
                /month.
              </p>
            </div>
          )}

          {(canceled || error) && (
            <div className="mt-4 space-y-2">
              {canceled && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Checkout canceled. Your account isn&apos;t active yet — finish
                  payment to start.
                </div>
              )}
              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}
            </div>
          )}
          {stepError && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {stepError}
            </div>
          )}

          <form action={startSignup} className="mt-5">
            <input type="hidden" name="name" value={displayName} />
            <input type="hidden" name="timezone" value={timezone} />
            <input type="hidden" name="firstName" value={firstName} />
            <input type="hidden" name="lastName" value={lastName} />
            <input type="hidden" name="email" value={email} />
            <input type="hidden" name="phone" value={phone} />
            <input type="hidden" name="username" value={username} />
            <input type="hidden" name="password" value={password} />
            <input type="hidden" name="agree" value={agreed ? "1" : ""} />
            <input type="hidden" name="accountType" value={accountType} />
            <input type="hidden" name="heardAbout" value={heardAbout} />
            <input
              type="hidden"
              name="heardAboutDetail"
              value={heardAboutDetail}
            />
            <input type="hidden" name="ref" value={referralCode} />
            <input type="hidden" name="utm" value={utm} />
            <input type="hidden" name="preset" value={preset} />
            <input
              type="hidden"
              name="features"
              value={finalFeatures.join(",")}
            />
            <input
              type="hidden"
              name="focusPacks"
              value={focusPacks.join(",")}
            />
            <div className="flex gap-3">
              {step > 1 && !(autoShortcut && step === 2) && (
                <button
                  type="button"
                  onClick={back}
                  className={secondaryButtonClass}
                >
                  Back
                </button>
              )}
              {(step === 3 || (autoShortcut && step === 2)) &&
              path === "business" &&
              (industry === "auto" || industry === "other") ? (
                <button
                  key="pay"
                  type="submit"
                  disabled={!contactIsValid || !industry}
                  className={primaryButtonClass}
                >
                  Continue to payment
                </button>
              ) : step === 4 && path === "personal" ? (
                <button
                  key="pay"
                  type="submit"
                  disabled={!contactIsValid || !invoiceChoice}
                  className={primaryButtonClass}
                >
                  Continue to payment
                </button>
              ) : (
                <button
                  key="continue"
                  type="button"
                  onClick={next}
                  disabled={step === 1 && !path}
                  className={primaryButtonClass}
                >
                  Continue
                </button>
              )}
            </div>
            <p className="mt-3 text-center text-[11px] text-zinc-500">
              {trialDays > 0
                ? `${trialDays}-day free trial. Card required, not charged until the trial ends. Cancel online anytime.`
                : "Renews monthly until you cancel. Cancel online anytime."}
            </p>
          </form>
        </div>
        <div className="text-center text-xs text-zinc-500">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-zinc-700 underline">
            Sign in
          </Link>
        </div>
        <div className="text-center text-[11px] text-zinc-400">{ownerLine}</div>
      </div>
    </div>
  );
}
