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
  /** How-to guides: ordered steps, shown before the feature list. */
  steps?: { title: string; desc: string }[];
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
      "Looking for an affordable alternative to Identifix? Vultrix is shop software plus vehicle intel for one flat monthly price, with a built-in Identifix import.",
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
  },  {
    slug: "auto-repair-estimate-software",
    title: "Auto Repair Estimate Software with Online Approval | Vultrix",
    description:
      "Write auto repair estimates with labor, parts and fees, send a link, and let customers approve from their phone. Turn approved work into a repair order.",
    account: "AUTO_SHOP",
    kicker: "Estimates and approvals",
    h1: "Write the estimate, send a link, get the yes",
    intro:
      "Most of a repair shop's day goes to estimates and waiting on approvals. Vultrix lets you build an estimate in a few clicks and send it as a link the customer can open and approve on their phone.",
    pains: [
      "Phone tag with customers while the car takes up a bay",
      "Estimates written by hand that are hard to read later",
      "Arguments over what the customer actually said yes to",
      "Retyping an estimate into a repair order once it's approved",
    ],
    features: [
      { title: "Labor, parts and fee lines", desc: "Add labor hours, parts with part numbers and prices, and shop fees. Tax and totals are worked out for you." },
      { title: "Approval link", desc: "Send the estimate as a link. The customer opens it on any phone and approves the work, so you have a record of what they agreed to." },
      { title: "Canned jobs", desc: "Save common jobs like brakes or an oil change and drop them into any estimate in one click." },
      { title: "Estimate to repair order", desc: "Approved work moves straight onto the repair order. Nothing to retype." },
      { title: "Inspection photos", desc: "Attach inspection photos so the customer can see why the work is needed." },
    ],
    faqs: [
      { q: "How does the customer get the estimate?", a: "Vultrix creates a link for the estimate. You send it to the customer by text or email from your own phone or email, and they open it in their browser. There's nothing for them to install." },
      { q: "Can the customer pay from the same link?", a: "Yes. Customers can pay by card through Stripe from their portal link once the work is invoiced." },
      { q: "Can I use my own labor rate?", a: "Yes. You set your shop's labor rate, tax and fees, and every estimate uses them." },
    ],
  },
  {
    slug: "digital-vehicle-inspection-software",
    title: "Digital Vehicle Inspection Software for Shops | Vultrix",
    description:
      "Digital vehicle inspections with photos that customers can see on their phone. Build trust, explain the work and sell the repairs the car really needs.",
    account: "AUTO_SHOP",
    kicker: "Digital inspections",
    h1: "Show customers what you see under the car",
    intro:
      "A photo explains a worn brake pad better than any phone call. Vultrix lets your techs record an inspection with photos and share it with the customer, alongside the estimate.",
    pains: [
      "Customers who don't believe the car needs the work",
      "Paper inspection sheets that get greasy and lost",
      "Techs and service writers retelling the same findings",
    ],
    features: [
      { title: "Photo inspections", desc: "Techs add findings with photos from a phone or tablet in the bay." },
      { title: "Share with the customer", desc: "Send the inspection as a link so the customer can see the photos and notes for themselves." },
      { title: "Tied to the vehicle", desc: "Every inspection is saved to the vehicle's history, so next visit you can see what was flagged last time." },
      { title: "Straight into the estimate", desc: "Turn findings into estimate lines without writing them out twice." },
    ],
    faqs: [
      { q: "Do my techs need a special device?", a: "No. Inspections work in the browser on any phone or tablet with a camera." },
      { q: "Can I see past inspections for a car?", a: "Yes. Inspections are stored with the vehicle, next to its past repair orders and invoices." },
    ],
  },
  {
    slug: "mobile-mechanic-software",
    title: "Mobile Mechanic Software: Estimates, Invoices, Pay | Vultrix",
    description:
      "Software for mobile mechanics that works from your phone: VIN decode, estimates, approvals, invoices and card payments by link. No contract.",
    account: "AUTO_SHOP",
    kicker: "For mobile mechanics",
    h1: "Run your mobile repair business from your phone",
    intro:
      "When the shop is your truck, you need software that works in a driveway. Vultrix runs in your phone's browser, so you can decode the VIN, write the estimate, get approval and get paid on the spot.",
    pains: [
      "Writing invoices at night after a full day of jobs",
      "Customers who say they'll pay later",
      "No record of what you did on a car six months ago",
    ],
    features: [
      { title: "VIN decode", desc: "Decode a VIN in seconds and see open recalls for the vehicle." },
      { title: "Estimates with approval", desc: "Send an estimate link and let the customer approve before you start." },
      { title: "Get paid on the spot", desc: "Send a pay link and the customer pays by card through Stripe." },
      { title: "Vehicle history", desc: "Every job is saved to the vehicle so you know what you did last time." },
    ],
    faqs: [
      { q: "Does it work without a laptop?", a: "Yes. Vultrix works in the browser on your phone. Nothing to install." },
      { q: "Is it priced for a one-person business?", a: "Yes. It's one flat monthly price with no per-technician fees and no contract." },
    ],
  },
  {
    slug: "affordable-shop-management-software",
    title: "Affordable Shop Management Software for Small Shops | Vultrix",
    description:
      "Shop management software for small independent repair shops at one low flat monthly price. Estimates, repair orders, inspections, parts and payments.",
    account: "AUTO_SHOP",
    kicker: "Affordable shop software",
    h1: "Full shop software at a small-shop price",
    intro:
      "Vultrix was built for independent shops that don't need an enterprise system or an enterprise bill. You get estimates, repair orders, inspections, parts, invoices and online payments for one flat monthly price.",
    pains: [
      "Paying more for software every year",
      "Per-technician fees that punish you for growing",
      "Long contracts that are hard to get out of",
    ],
    features: [
      { title: "One flat price", desc: "One monthly price for the shop. No per-technician fees, no contract." },
      { title: "Everything for the job", desc: "Estimates, approvals, repair orders, inspections, invoices and payments in one place." },
      { title: "Vehicle intel", desc: "Open recalls, NHTSA owner complaints and known fixes from your own repair history." },
      { title: "Easy to move in", desc: "Import customers and vehicles by CSV, with a built-in importer for Identifix Shop Management exports." },
    ],
    faqs: [
      { q: "What does it cost?", a: "The Auto Repair Shop plan is one flat monthly price, shown on this page, after a free trial. Cancel any time." },
      { q: "Is there a setup fee?", a: "No. Sign up, start the free trial and import your data yourself, or ask the team for help." },
    ],
  },
  {
    slug: "how-to-get-customer-approval-for-auto-repairs",
    title: "How to Get Customer Approval for Auto Repairs Faster | Vultrix",
    description:
      "A practical guide for repair shops: how to get estimates approved faster, with less phone tag and a clear record of what the customer agreed to.",
    account: "AUTO_SHOP",
    kicker: "Guide: faster repair approvals",
    h1: "How to get repair approvals faster",
    intro:
      "Every hour a car waits for a yes is an hour the bay isn't earning. These steps help any shop cut the wait, whatever software you use.",
    pains: [
      "Calls that go to voicemail while the car sits on the lift",
      "Customers who don't understand what they're approving",
      "No written record when there's a dispute later",
    ],
    steps: [
      { title: "Inspect before you call", desc: "Finish the inspection and take photos of anything you're recommending. A customer who can see a cracked belt says yes faster." },
      { title: "Split the estimate into needs and wants", desc: "Put safety items first and separate them from work that can wait. Customers approve faster when the choice is clear." },
      { title: "Send it in writing", desc: "Text or email the estimate with photos instead of reading it over the phone. People open a text far sooner than they call back." },
      { title: "Ask for approval in the same message", desc: "Make the next step obvious: approve here. In Vultrix, the customer taps the estimate link and approves on their phone." },
      { title: "Keep the record", desc: "Save what was approved, when and by whom, with the repair order. It settles questions at pickup." },
      { title: "Follow up once", desc: "If there's no answer in an hour or two, call. The written estimate makes that call short." },
    ],
    features: [
      { title: "Estimate links", desc: "Send an estimate the customer can open and approve on any phone." },
      { title: "Inspection photos", desc: "Show the customer what the tech found." },
      { title: "Approved work flows to the repair order", desc: "No retyping once the customer says yes." },
    ],
    faqs: [
      { q: "Is a text approval valid?", a: "Rules on written repair authorization vary by state. Check your state's consumer protection rules for auto repair, and keep a record of every approval." },
      { q: "Do I need software to do this?", a: "No, but software keeps the estimate, photos and approval together and saves you retyping." },
    ],
  },
  {
    slug: "how-to-get-paid-faster-auto-repair",
    title: "How Auto Repair Shops Can Get Paid Faster | Vultrix",
    description:
      "Practical steps for auto repair shops to get paid faster: clear invoices, card payment by link, deposits for big jobs and simple follow-up.",
    account: "AUTO_SHOP",
    kicker: "Guide: getting paid faster",
    h1: "How to get paid faster at your repair shop",
    intro:
      "Late payments hurt a small shop more than slow weeks. These habits help you get paid at pickup, or before the customer even arrives.",
    pains: [
      "Customers who pick up and promise to pay later",
      "Invoices that cause questions and delay payment",
      "Hours spent chasing money instead of fixing cars",
    ],
    steps: [
      { title: "Start with an approved estimate", desc: "Most payment disputes start with surprise charges. If the customer approved the estimate in writing, the invoice matches what they expected." },
      { title: "Make the invoice easy to read", desc: "List labor, parts and fees clearly, with your shop name and contact details. A clear invoice gets fewer questions." },
      { title: "Send a pay link when the car is ready", desc: "Let the customer pay by card from their phone before they arrive. In Vultrix, the invoice link includes card payment through Stripe." },
      { title: "Take deposits on big jobs", desc: "For engine or transmission work, or special-order parts, ask for part of the cost up front." },
      { title: "Follow up on a schedule", desc: "Check what's owed every week and follow up the same way each time. A short reminder works better than a long silence." },
    ],
    features: [
      { title: "Invoices with a pay link", desc: "Customers pay by card from the invoice link, and it's marked paid on its own." },
      { title: "What's owed at a glance", desc: "Reports show money owed and revenue so you know who to follow up with." },
      { title: "Clean, branded PDFs", desc: "Your logo and shop details on every invoice." },
    ],
    faqs: [
      { q: "What does card processing cost?", a: "Card payments go through Stripe, which charges its own processing fees. Check Stripe's pricing page for current rates." },
      { q: "Can customers still pay at the counter?", a: "Yes. You can record cash, check or card payments taken in the shop." },
    ],
  },
  {
    slug: "how-to-switch-shop-management-software",
    title: "How to Switch Auto Shop Management Software | Vultrix",
    description:
      "A step-by-step guide to moving your repair shop to new software: exporting data, testing an import, training staff and picking a switch-over day.",
    account: "AUTO_SHOP",
    kicker: "Guide: switching shop software",
    h1: "How to switch shop management software without the headache",
    intro:
      "Most shops stay on software they don't like because moving feels risky. It doesn't have to be. Here is a plan that keeps the shop running while you switch.",
    pains: [
      "Worry about losing years of customer and vehicle history",
      "No time to retrain the team in a busy week",
      "Not knowing what the old system will let you export",
    ],
    steps: [
      { title: "Export everything first", desc: "Ask your current provider how to export customers, vehicles and invoice history, usually as CSV files. Keep a copy before you cancel anything." },
      { title: "Test the import on a trial", desc: "Start a free trial of the new system and import a copy of your data. Check a few customers you know well to make sure the history came across." },
      { title: "Set up your shop details", desc: "Enter your labor rate, tax, fees, canned jobs and logo before the switch so the first real job goes smoothly." },
      { title: "Train on real jobs", desc: "Run a few jobs through both systems for a day or two. People learn faster on real cars than on a demo." },
      { title: "Pick a quiet switch-over day", desc: "Choose the start of a week or month, finish open jobs in the old system, and start new ones in the new one." },
      { title: "Keep the old export", desc: "Keep your exported files after you switch, in case you need to look something up." },
    ],
    features: [
      { title: "CSV import", desc: "Import customers and vehicles from a spreadsheet." },
      { title: "Identifix Shop Management importer", desc: "A built-in importer reads Identifix Shop Management's CSV export: customers, vehicles and invoice history, kept linked." },
      { title: "Free trial to test it", desc: "Try your import and your workflow before you pay anything." },
    ],
    faqs: [
      { q: "Will I lose my history?", a: "Not if you export it first. Keep the export files even after you switch." },
      { q: "Can someone help me move?", a: "Yes. Email the Vultrix team and we'll help you with the import." },
    ],
    disclaimer:
      "Identifix is a trademark of its owner. Vultrix is not affiliated with, endorsed by or sponsored by Identifix. The name is used only to describe compatibility.",
  },
  {
    slug: "how-to-choose-auto-repair-shop-software",
    title: "How to Choose Auto Repair Shop Software: A Checklist | Vultrix",
    description:
      "What to look for in auto repair shop software: price, contract terms, estimates and approvals, payments, data export and ease of use. A plain checklist.",
    account: "AUTO_SHOP",
    kicker: "Guide: choosing shop software",
    h1: "How to choose auto repair shop software",
    intro:
      "There are many shop systems, and the demos all look good. This checklist helps you compare them on what matters to a small independent shop.",
    pains: [
      "Sales demos that skip the parts you use every day",
      "Prices that are hard to find before a sales call",
      "Getting locked into a contract before you know it fits",
    ],
    steps: [
      { title: "Know the full monthly cost", desc: "Ask about per-user or per-technician fees, add-ons, setup fees and price increases. Write down the total for your shop size." },
      { title: "Check the contract", desc: "Month-to-month or annual? What happens if you cancel? Can you get your data out?" },
      { title: "Time a real estimate", desc: "In a trial, write an estimate for a job you did last week. Count the clicks and the minutes." },
      { title: "Test customer approval", desc: "Send yourself an estimate and approve it on your phone. That's what your customers will see." },
      { title: "Test getting paid", desc: "Check how customers pay, what processing costs, and how fast the money reaches you." },
      { title: "Check what's included and what isn't", desc: "Some systems include repair information or wiring diagrams and some don't. Know which you need and price them separately if needed." },
      { title: "Ask about moving your data", desc: "Can it import your current customers, vehicles and history? Try it during the trial." },
    ],
    features: [
      { title: "Clear, flat price", desc: "Vultrix shows its price up front: one monthly price for the shop, no contract." },
      { title: "Free trial with your own data", desc: "Import a copy of your data and try real jobs before you pay." },
      { title: "Honest about scope", desc: "Vultrix is shop management plus vehicle intel. It is not an OEM repair-procedure or wiring-diagram database." },
    ],
    faqs: [
      { q: "Should I pick the system with the most features?", a: "Not always. Pick the one your team will actually use every day, at a price that makes sense for your shop." },
      { q: "How long should a trial be?", a: "Long enough to run real jobs through it. Vultrix's free trial is shown on this page." },
    ],
  },
  {
    slug: "auto-detailing-business-software",
    title: "Auto Detailing Business Software: Invoices, Schedule | Vultrix",
    description:
      "Invoices, customer records, scheduling and card payments for auto detailers, for one flat monthly price. Works on your phone. Free trial.",
    account: "BUSINESS",
    kicker: "For auto detailers",
    h1: "Book, invoice and get paid for every detail",
    intro:
      "Detailing is busy, hands-on work. Vultrix keeps your customers, appointments and invoices in one place and lets customers pay by card from a link.",
    pains: [
      "Appointments in your texts, customers in your contacts",
      "Chasing payment after the car is already gone",
      "No easy way to see repeat customers",
    ],
    features: [
      { title: "Schedule", desc: "Appointments and reminders in the same place as your customers." },
      { title: "Invoices and pay links", desc: "Send an invoice the customer can pay by card through Stripe." },
      { title: "Customer records", desc: "Contact details, notes and history for every customer." },
      { title: "Reports", desc: "See money in and what is still owed." },
    ],
    faqs: [
      { q: "Does it work on my phone?", a: "Yes. Vultrix runs in your phone's browser with nothing to install." },
      { q: "Is there a contract?", a: "No. It's month-to-month and you can cancel any time." },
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
export const PUBLIC_INDEXABLE_PATHS = ["/", "/signup", "/terms", "/privacy", "/accessibility", "/status", "/websites", "/websites/terms"] as const;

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
