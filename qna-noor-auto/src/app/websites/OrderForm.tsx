"use client";

import Link from "next/link";
import { useState } from "react";

type Plan = "PAID" | "PROMO";

const input =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none";
const label = "block text-sm font-medium text-zinc-800";

export default function OrderForm({
  freeSlotsLeft,
  initialPlan,
}: {
  freeSlotsLeft: number;
  initialPlan: Plan;
}) {
  const [plan, setPlan] = useState<Plan>(
    initialPlan === "PROMO" && freeSlotsLeft > 0 ? "PROMO" : "PAID",
  );
  const [hasDomain, setHasDomain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "");
    try {
      const res = await fetch("/api/website-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          shopName: s("shopName"),
          contactName: s("contactName"),
          email: s("email"),
          phone: s("phone"),
          address: s("address"),
          city: s("city"),
          state: s("state"),
          services: s("services"),
          hours: s("hours"),
          hasDomain,
          domain: s("domain"),
          photosLink: s("photosLink"),
          notes: s("notes"),
          acceptTerms: f.get("acceptTerms") === "on",
          acceptPromo: f.get("acceptPromo") === "on",
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        redirect?: string;
      };
      if (!res.ok || !body.redirect) {
        setError(body.error ?? "Something went wrong. Please try again.");
        setBusy(false);
        return;
      }
      window.location.href = body.redirect;
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <fieldset>
        <legend className={label}>Which option?</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <PlanCard
            checked={plan === "PAID"}
            onSelect={() => setPlan("PAID")}
            title="$350 website package"
            body="Website, first-year domain and hosting, plus 12 months of Vultrix free."
          />
          <PlanCard
            checked={plan === "PROMO"}
            disabled={freeSlotsLeft === 0}
            onSelect={() => setPlan("PROMO")}
            title="Free website for promotion"
            body={
              freeSlotsLeft > 0
                ? `Only ${freeSlotsLeft} left. You help spread the word about Vultrix.`
                : "All free spots are taken."
            }
          />
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="shopName" label="Shop name" required />
        <Field name="contactName" label="Your name" required />
        <Field name="email" label="Email" type="email" required />
        <Field name="phone" label="Shop phone" type="tel" required />
        <Field name="address" label="Street address" />
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Field name="city" label="City" />
          </div>
          <Field name="state" label="State" />
        </div>
      </div>

      <div>
        <label htmlFor="services" className={label}>
          Services you offer
        </label>
        <textarea
          id="services"
          name="services"
          rows={3}
          placeholder="Brakes, oil changes, state inspections, diagnostics, tires…"
          className={input}
        />
      </div>
      <div>
        <label htmlFor="hours" className={label}>
          Hours
        </label>
        <textarea
          id="hours"
          name="hours"
          rows={2}
          placeholder="Mon–Fri 8–6, Sat 8–1, closed Sunday"
          className={input}
        />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm text-zinc-800">
          <input
            type="checkbox"
            checked={hasDomain}
            onChange={(e) => setHasDomain(e.target.checked)}
          />
          I already own a web address (domain)
        </label>
        <Field
          name="domain"
          label={hasDomain ? "Your domain" : "Web address you'd like (we'll check it's free)"}
          placeholder="joesgarage.com"
        />
      </div>

      <Field
        name="photosLink"
        label="Link to your photos (optional)"
        placeholder="https://photos.app.goo.gl/… or a Google Drive folder"
      />
      <p className="-mt-3 text-xs text-zinc-500">
        No link? After you order, just text or email us photos of your shop, sign
        and team. Use only photos you took or have the right to use.
      </p>

      <div>
        <label htmlFor="notes" className={label}>
          Anything else (logo, colors, reviews you already have, specials)
        </label>
        <textarea id="notes" name="notes" rows={3} className={input} />
      </div>

      <label className="flex items-start gap-2 text-sm text-zinc-700">
        <input type="checkbox" name="acceptTerms" required className="mt-1" />
        <span>
          I agree to the{" "}
          <Link href="/websites/terms" className="underline" target="_blank">
            website service terms
          </Link>
          .
        </span>
      </label>
      {plan === "PROMO" && (
        <label className="flex items-start gap-2 text-sm text-zinc-700">
          <input type="checkbox" name="acceptPromo" required className="mt-1" />
          <span>
            I agree to the{" "}
            <Link href="/websites/terms#promotion" className="underline" target="_blank">
              promotion terms
            </Link>
            , including saying I got the website free whenever I post or talk
            about Vultrix.
          </span>
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-zinc-900 px-6 py-3 text-base font-semibold text-white hover:bg-zinc-700 disabled:opacity-60"
      >
        {busy
          ? "Working…"
          : plan === "PAID"
            ? "Continue to secure payment ($350)"
            : "Request my free website"}
      </button>
      {plan === "PAID" && (
        <p className="text-center text-xs text-zinc-500">
          You&apos;ll pay by card on Stripe&apos;s secure checkout page.
        </p>
      )}
    </form>
  );
}

function Field({
  name,
  label: text,
  type = "text",
  required,
  placeholder,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className={label}>
        {text}
        {required && <span className="text-red-600"> *</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className={input}
      />
    </div>
  );
}

function PlanCard({
  checked,
  disabled,
  onSelect,
  title,
  body,
}: {
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  title: string;
  body: string;
}) {
  return (
    <label
      className={`block cursor-pointer rounded-xl border p-4 ${
        checked ? "border-zinc-900 ring-2 ring-zinc-900" : "border-zinc-300"
      } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <input
        type="radio"
        name="plan"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
      />
      <div className="font-semibold">{title}</div>
      <div className="mt-1 text-sm text-zinc-600">{body}</div>
    </label>
  );
}
