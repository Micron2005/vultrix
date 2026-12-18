// Public, search-friendly landing pages ("/for/<slug>"). Each page targets one
// search intent with its own copy so they aren't thin duplicates of the
// homepage. Framework-free so it stays unit-testable; the page component,
// sitemap and robots rules all read from here.

export type SeoAccount = "AUTO_SHOP" | "BUSINESS" | "PERSONAL";

export type SeoPage = {
  slug: string;
  /** <title>; keep under ~60 characters. */
  title: string;
  /** Meta description; keep under ~160 characters. */
  description: string;
  account: SeoAccount;
  kicker: string;
  h1: string;
  intro: string;
  pains: string[];
  features: { title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  /** Small print under the FAQ, e.g. a trademark notice on comparison pages. */
  disclaimer?: string;
};

export const SEO_PAGES: readonly SeoPage[] = [
  {
    slug: "auto-repair-shop-software",
    title: "Auto Repair Shop Software | Vultrix",
    description:
      "Run your auto repair shop from one place: estimates, repair orders, VIN decode, parts, invoices and online payments. Built by a working shop.",
    account: "AUTO_SHOP",
    kicker: "For independent auto repair shops",
    h1: "Shop management software built by a working repair shop",
    intro:
      "Vultrix started inside a real auto repair shop. It covers the whole job, from the first phone call to the paid invoice, without the enterprise price tag or a long contract.",
    pains: [
      "Paper repair orders and whiteboards that get lost or can't be read",
      "Chasing approvals by phone while the car sits on the lift",
      "Not knowing which customers are due for service",
      "Paying for big shop systems with features you never use",
    ],
    features: [
      { title: "Estimates and repair orders", desc: "Build labor, parts and fee lines, send an estimate link, and turn it into a repair order once the customer approves from their phone." },
      { title: "VIN and plate lookup", desc: "Decode a VIN in seconds, with year, make, model and open recalls, so intake is fast and accurate." },
      { title: "Inspections", desc: "Digital inspections with photos that you can share with the customer to explain the work." },
      { title: "Parts and inventory", desc: "Track stock, see what fits a vehicle, print bin QR codes and get low-stock alerts." },
      { title: "Invoices and online payment", desc: "Clean PDF invoices and a pay link, powered by Stripe, so customers can pay from their phone." },
      { title: "Service reminders", desc: "See which vehicles are due and bring customers back at the right time." },
    ],
    faqs: [
      { q: "Is Vultrix good for a small or one-bay shop?", a: "Yes. It was built for an independent shop, and you only pay one flat monthly price with no per-technician fees." },
      { q: "Can my technicians use it on a tablet?", a: "Yes. Vultrix runs in any modern browser, so it works on a tablet in the bay, a phone, or the front-desk computer." },
      { q: "Can I bring my customers and vehicles from another system?", a: "Yes. You can import customers and vehicles by CSV, and the team can help you move over." },
    ],
  },
  {
    slug: "identifix-alternative",
    title: "Affordable Identifix Alternative for Repair Shops | Vultrix",
    description:
      "Looking for a cheaper alternative to Identifix? Vultrix is shop software plus vehicle intel for one flat monthly price, with a built-in Identifix import.",
    account: "AUTO_SHOP",
    kicker: "An affordable alternative to Identifix",
    h1: "Shop software that doesn't cost a fortune every month",
    intro:
      "Vultrix was built by a shop owner who got tired of paying a lot for software that still slowed the shop down. It runs the whole job, from estimate to paid invoice, adds recalls, owner complaints and known fixes for the car in your bay, and costs one flat monthly price.",
    pains: [
      "A software bill that keeps growing while the shop's margins don't",
      "Paying for features you never use just to get the few you need",
      "Screens that slow down your service writers and techs",
      "Feeling stuck because your customer history is hard to move",
    ],
    features: [
      { title: "Bring your Identifix data", desc: "A built-in importer reads Identifix Shop Management's CSV export: customers, vehicles and invoice history, kept linked together." },
      { title: "Vehicle intel", desc: "For any year, make and model: open recalls, NHTSA owner complaints, and known fixes pulled from your own past repair orders." },
      { title: "Fixes from other shops", desc: "Shops that choose to share their fixes also see fixes and repair videos shared by other Vultrix shops." },
      { title: "Estimates and repair orders", desc: "Labor, parts and fees, a link the customer approves from their phone, and a clean path to the paid invoice." },
      { title: "VIN decode and parts", desc: "Decode a VIN in seconds, see parts tagged to the vehicle, and keep inventory with QR bin labels." },
      { title: "One flat price", desc: "One monthly price for the shop, month-to-month, with a free trial and no per-technician fees." },
    ],
    faqs: [
      { q: "Can I move my data from Identifix Shop Management?", a: "Yes. Vultrix has an import page built for Identifix Shop Management's multi-file CSV export. It brings in customers, vehicles and invoice history and keeps them linked." },
      { q: "Does Vultrix replace OEM repair information?", a: "Not today. Vultrix gives you recalls, NHTSA owner complaints and known fixes from real shops, but it is not an OEM repair-procedure or wiring-diagram database. Deeper repair information is on the roadmap." },
      { q: "How much does it cost?", a: "The Auto Repair Shop plan is one flat monthly price, shown on this page, with no contract. You start with a free trial and can cancel any time." },
      { q: "Can I try it before I switch?", a: "Yes. Open the live demo with sample data, or start a free trial and import a copy of your data to see how it looks." },
    ],
    disclaimer:
      "Identifix is a trademark of its owner. Vultrix is not affiliated with, endorsed by or sponsored by Identifix. The name is used only to describe compatibility and comparison.",
  },
  {
    slug: "mechanic-invoice-app",
    title: "Mechanic Invoice App with Online Payments | Vultrix",
    description:
      "Write mechanic invoices with labor, parts and fees, send a link, and get paid online. Works on your phone. Free trial, no contract.",
    account: "AUTO_SHOP",
    kicker: "For mechanics and mobile techs",
    h1: "Mechanic invoices you can send from your phone",
    intro:
      "Stop writing invoices by hand at the end of the day. Vultrix builds professional invoices from the work you already logged and lets your customer pay from a link.",
    pains: [
      "Hand-written invoices that look unprofessional",
      "Forgetting to bill for a part or shop supplies",
      "Waiting days to get paid",
      "No record of what you did on a car last time",
    ],
    features: [
      { title: "Labor, parts and fees in one invoice", desc: "Add labor hours, parts with part numbers, and shop fees. Totals and tax are worked out for you." },
      { title: "Pay link", desc: "Customers pay by card from a link, through Stripe, and the invoice is marked paid on its own." },
      { title: "Vehicle history", desc: "Every invoice is tied to the vehicle, so you can see past work in seconds." },
      { title: "Branded PDFs", desc: "Your shop name, logo and colors on every invoice and estimate." },
    ],
    faqs: [
      { q: "Do I need a computer?", a: "No. Everything works in your phone's browser, with nothing to install." },
      { q: "How do customers pay?", a: "They tap the link you send and pay by card. Payments go through Stripe." },
      { q: "Is there a contract?", a: "No. Vultrix is month-to-month and you can cancel any time." },
    ],
  },
  {
    slug: "repair-order-software",
    title: "Repair Order Software for Auto Shops | Vultrix",
    description:
      "Digital repair orders for auto shops: track every job from estimate to paid, assign technicians, log hours and share updates with customers.",
    account: "AUTO_SHOP",
    kicker: "Digital repair orders",
    h1: "Track every repair order from estimate to paid",
    intro:
      "See every car in the shop, what state its job is in, who is working on it, and what is still owed, on one screen.",
    pains: [
      "Not knowing which jobs are waiting on parts or approval",
      "Technician hours that never make it onto the invoice",
      "Customers calling to ask if their car is ready",
    ],
    features: [
      { title: "Job board", desc: "Every open repair order with its status, so the whole team sees what's next." },
      { title: "Technician time", desc: "Assign jobs to technicians and track their hours for payroll and reports." },
      { title: "Canned jobs", desc: "Save common jobs like an oil change or brake job and add them in one click." },
      { title: "Customer updates", desc: "Share an estimate or inspection link so customers can approve work without a phone call." },
    ],
    faqs: [
      { q: "Can I save common jobs?", a: "Yes. Canned jobs let you add a saved set of labor and parts lines to any repair order." },
      { q: "Does it show what customers owe?", a: "Yes. Reports show revenue, money owed and technician hours at a glance." },
    ],
  },
  {
    slug: "small-business-invoicing-software",
    title: "Simple Invoicing and Inventory for Small Business | Vultrix",
    description:
      "Invoices, customers, inventory and reports for any small business, for one flat monthly price. Customers can pay online. Free trial.",
    account: "BUSINESS",
    kicker: "For small businesses",
    h1: "Invoices, customers and inventory for your small business",
    intro:
      "Vultrix gives a small business the basics it needs to get paid and stay organized, without stitching together five different apps.",
    pains: [
      "Invoices in one app, customers in a spreadsheet, stock on paper",
      "Late payments because paying you is a hassle",
      "No clear view of what came in and what went out this month",
    ],
    features: [
      { title: "Invoices and pay links", desc: "Send invoices that customers can pay online by card through Stripe." },
      { title: "Customer records", desc: "Contact details, history and notes for every customer." },
      { title: "Inventory", desc: "Track stock levels and get low-stock alerts." },
      { title: "Income, expenses and reports", desc: "See money in and out and what is still owed, with exports by CSV." },
      { title: "Schedule", desc: "Appointments and reminders in the same place as the rest of your work." },
    ],
    faqs: [
      { q: "What kinds of businesses use it?", a: "Any small service or product business that sends invoices and keeps customer records, such as trades, detailers, salons or retail." },
      { q: "Can I import my existing customers?", a: "Yes. Import by CSV, and export whenever you like." },
    ],
  },
  {
    slug: "personal-organizer-app",
    title: "Personal Organizer for Money, Goals and Schedule | Vultrix",
    description:
      "One app for your money, calendar, notes, goals and daily routines, with a built-in AI assistant. Pick only the tools you want.",
    account: "PERSONAL",
    kicker: "For personal use",
    h1: "Your money, schedule, notes and goals in one place",
    intro:
      "Pick the tools you want, skip the rest. Vultrix Personal keeps your budget, calendar, notes and goals together, with an assistant that can add things for you by voice or chat.",
    pains: [
      "Budget in one app, calendar in another, notes everywhere",
      "Goals that are forgotten by February",
      "Too many subscriptions for simple things",
    ],
    features: [
      { title: "Money", desc: "Track income and expenses and see where your money goes." },
      { title: "Schedule and reminders", desc: "A calendar and reminders that work on any device." },
      { title: "Goals and routines", desc: "Set goals, build daily routines and see your progress." },
      { title: "Notes", desc: "Quick notes and longer documents, searchable in one place." },
      { title: "AI assistant", desc: "Add events, take notes and ask questions by voice or chat, using your own OpenAI or Anthropic key." },
    ],
    faqs: [
      { q: "Can I add invoices later?", a: "Yes. Personal accounts can add invoices and customer records as an add-on." },
      { q: "Does the AI assistant cost extra?", a: "No. It's included; you connect your own OpenAI or Anthropic key." },
    ],
  },
];

export function findSeoPage(slug: string): SeoPage | null {
  return SEO_PAGES.find((page) => page.slug === slug) ?? null;
}

/** Canonical public origin, without a trailing slash. */
export function siteUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();
  return (configured || "https://vultrix.net").replace(/\/$/, "");
}

/** Public, indexable paths (besides the /for pages) for the sitemap. */
export const PUBLIC_INDEXABLE_PATHS = ["/", "/signup", "/terms", "/privacy", "/status"] as const;

/** Paths crawlers should skip: private app pages and per-customer links. */
export const ROBOTS_DISALLOW = [
  "/api/",
  "/admin",
  "/demo",
  "/p/",
  "/e/",
  "/a/",
  "/q/",
  "/b/",
  "/i/",
  "/unsubscribe",
  "/reset-password",
] as const;
