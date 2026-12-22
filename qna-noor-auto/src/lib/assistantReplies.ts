// Built-in answers for the "Ask Vultrix" chat on the landing page, used when
// the AI sales chat (/api/sales-chat) is off or fails. Kept framework-free so
// it can be unit tested.
//
// Keywords match whole words only: plain substring matching sent "repair" to
// the talk-to-a-human answer (it contains "rep") and "shop" to the shop plug.

export type AssistantConfig = {
  brand: string;
  pricing: { auto: number; business: number; personalBase: number; invoicesAddon: number };
  trialDays: number;
  shopName: string;
  shopUrl: string;
};

export type AssistantReply = {
  text: string;
  quick?: string[];
  action?: "capture" | "offer";
};

function normalize(raw: string): string {
  return ` ${(raw || "").toLowerCase().replace(/[^a-z0-9$]+/g, " ").trim()} `;
}

/** True when any phrase appears in the text as whole words. */
export function hasWords(raw: string, ...phrases: string[]): boolean {
  const t = normalize(raw);
  return phrases.some((p) => {
    const n = normalize(p);
    if (n.trim() === "$") return t.includes("$");
    return n.trim() !== "" && t.includes(n);
  });
}

export function assistantReply(raw: string, cfg: AssistantConfig): AssistantReply {
  const has = (...ws: string[]) => hasWords(raw, ...ws);
  const p = cfg.pricing;

  // "Can my customers call me from the estimate?" is a product question, not a
  // request for the Vultrix team.
  const aboutTheirCustomers = has("customer", "customers", "client", "clients");
  if (
    has("human", "real person", "talk to someone", "talk to a person", "speak to", "sales rep", "rep", "contact", "connect me", "connect with someone", "put me in touch") ||
    (has("callback", "call back", "call me") && !aboutTheirCustomers)
  )
    return { action: "capture", text: `Happy to connect you with the ${cfg.brand} team. Leave your name and email below and they'll get back to you.` };

  if (has("price", "prices", "pricing", "cost", "costs", "how much", "$", "monthly", "per month", "fee", "fees", "expensive", "cheap", "afford", "subscription", "plan", "plans"))
    return { text: `One plan per account type, billed monthly with no contract: an Auto Repair Shop is $${p.auto}/mo, a Business is $${p.business}/mo, and a Personal account is $${p.personalBase}/mo (invoices and customers are a $${p.invoicesAddon}/mo add-on). Every plan starts with a ${cfg.trialDays}-day free trial. A card is required to sign up, but nothing is charged until the trial ends.`, quick: ["Free trial", "Live demo", "Talk to a human"] };

  if (has("trial", "free", "try it", "try", "test it", "need a card", "need a credit card", "card to start", "card to sign up", "card upfront", "card up front", "card required", "require a card"))
    return { text: `Every plan starts with a ${cfg.trialDays}-day free trial. A credit card is required to sign up, but nothing is charged until the trial ends, and you can cancel online before then. Tap Sign up at the top to start.`, quick: ["Pricing", "Live demo", "Talk to a human"] };

  if (has("demo", "sample", "see it", "look around"))
    return { text: "There's a live demo shop with sample data at vultrix.net/demo. Click around, nothing to sign up for.", quick: ["Pricing", "Free trial"] };

  if (has("sign up", "signup", "get started", "register", "create account", "onboard", "onboarding"))
    return { action: "capture", text: `You can start the ${cfg.trialDays}-day free trial from the Sign up button at the top. A card is required, but nothing is charged until the trial ends. Want help setting up? Leave your details and the team will get in touch.` };

  if (has("identifix", "switch", "switching", "import", "migrate", "move from", "export", "my data"))
    return { text: `${cfg.brand} has a built-in importer for Identifix Shop Management's CSV export (customers, vehicles and invoice history), plus CSV import and export for everything else. Your data stays yours, and the team can help move data from other systems.`, quick: ["Pricing", "Free trial", "Talk to a human"] };

  if (has("wiring", "diagram", "diagrams", "oem", "repair procedure", "repair procedures", "alldata", "mitchell"))
    return { text: `${cfg.brand} is shop management software with vehicle intel (recalls, NHTSA complaints and known fixes from your own repair orders). Wiring diagrams and OEM repair procedures aren't included today, because that data is licensed.`, quick: ["Features", "Pricing"] };

  if (has("invoice", "invoices", "estimate", "estimates", "quote", "repair order", "repair orders", "work order", "ro", "ros", "approval", "approve", "billing", "pay", "paid", "payment", "payments", "deposit", "card", "credit card"))
    return { text: "Build an estimate, send the customer one link, and they approve or decline each job and sign from their phone. That same link takes card payment through Stripe, including a deposit, and invoices go out as clean PDFs.", quick: ["Pricing", "Live demo", "Talk to a human"] };

  if (has("part", "parts", "inventory", "stock", "supplier", "suppliers"))
    return { text: "Track parts and inventory with bin QR codes and low-stock alerts, and add parts straight onto repair orders.", quick: ["Features", "Pricing"] };

  if (has("customer", "customers", "vehicle", "vehicles", "vin", "plate", "history", "recall", "recalls"))
    return { text: "Every customer and vehicle gets a searchable history of jobs, invoices and notes. VIN or plate lookup decodes the vehicle and shows open recalls.", quick: ["Features", "Free trial"] };

  if (has("reminder", "reminders", "follow up", "retention", "come back"))
    return { text: "Service reminders flag vehicles that are due, so you can reach out at the right time.", quick: ["Features", "Talk to a human"] };

  if (has("report", "reports", "revenue", "analytics", "owed", "profit", "dashboard"))
    return { text: "The dashboard and reports show revenue, money owed, tech hours and shop activity at a glance.", quick: ["Features", "Pricing"] };

  if (has("phone", "mobile", "tablet", "ipad", "device", "computer", "laptop", "android", "iphone", "install", "app"))
    return { text: "It works in any modern browser on a phone, tablet or computer. Nothing to install.", quick: ["Free trial", "Features"] };

  if (has("secure", "security", "stripe", "safe", "pci"))
    return { text: `Card payments run through Stripe. ${cfg.brand} never stores card numbers.`, quick: ["Pricing", "Free trial"] };

  if (has("assistant", "chatbot", "openai", "anthropic", "claude", "chatgpt", "voice", "ai"))
    return { text: `Every account includes a built-in AI assistant, voice or chat, when you connect your own OpenAI or Anthropic key. You can also press "Start a call" at the bottom left to talk to our voice assistant right now.`, quick: ["Pricing", "Free trial", "Talk to a human"] };

  if (has("who made", "who built", "founder", "about you", "who are you", "who uses", "customers using"))
    return { text: `${cfg.brand} was built by someone who grew up working in, and often running, their family's auto repair shop. That shop switched from Identifix to ${cfg.brand} and runs on it every day. It's new, so you'd be one of the first shops on it.`, quick: ["Pricing", "Free trial"] };

  if (has("how does it work", "how it works", "workflow", "setup", "set up", "features", "what does it do"))
    return { text: `Pick your account type at signup (auto shop, business or personal) and ${cfg.brand} shows only the tools that fit. For shops: VIN or plate lookup fills in the vehicle, canned jobs drop common work onto a repair order, customers approve from a link, and you get paid through the same link.`, quick: ["Pricing", "Live demo", "Talk to a human"] };

  if (has("my car", "fix my", "near me", "recommend a shop", "mechanic near"))
    return { text: cfg.shopUrl ? `Need actual auto repair? ${cfg.brand} is built by the crew at ${cfg.shopName}: ${cfg.shopUrl}.` : `${cfg.brand} is software for shops, so I can't book repairs, but it's built by a working shop, ${cfg.shopName}.`, quick: ["Features", "Talk to a human"] };

  if (has("hi", "hey", "hello", "yo", "sup", "good morning", "good afternoon", "good evening"))
    return { text: `Hey! I'm the ${cfg.brand} assistant, an automated bot (not a person). Ask me about pricing, the free trial, features or switching, or I can connect you with the team.`, quick: ["Pricing", "Free trial", "Features", "Talk to a human"] };

  if (has("thank", "thanks", "thank you", "appreciate", "cool", "great", "awesome", "nice", "ok", "okay"))
    return { text: "Anytime! Anything else I can help with?", quick: ["Pricing", "Free trial", "Talk to a human"] };

  return { action: "offer", text: `Good question. I'm a simple bot, so I can connect you with the ${cfg.brand} team, or you can press "Start a call" at the bottom left to ask our voice assistant. I can also answer questions about pricing, the free trial, features or switching.`, quick: ["Pricing", "Features", "Talk to a human"] };
}
