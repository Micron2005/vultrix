import Papa from "papaparse";

// Framework-free helpers for the sales calling workspace (/calls).

// ShopSetting keys.
export const SCRIPT_KEY = "sales_call_script";
export const SCRIPT_DOC_KEY = "sales_call_script_doc";
export const SHEET_KEY = "sales_call_sheet";

export const SALES_STATUSES = [
  { key: "NEW", label: "Not called", tone: "neutral" },
  { key: "NO_ANSWER", label: "No answer", tone: "neutral" },
  { key: "VOICEMAIL", label: "Left voicemail", tone: "info" },
  { key: "CALLBACK", label: "Call back", tone: "warning" },
  { key: "INTERESTED", label: "Interested", tone: "accent" },
  { key: "SOLD", label: "Signed up / sold", tone: "success" },
  { key: "NOT_INTERESTED", label: "Not interested", tone: "neutral" },
  { key: "WRONG_NUMBER", label: "Wrong / dead number", tone: "neutral" },
  { key: "DO_NOT_CALL", label: "Do not call", tone: "danger" },
] as const;

export type SalesStatus = (typeof SALES_STATUSES)[number]["key"];
export type SalesTone = (typeof SALES_STATUSES)[number]["tone"];

const STATUS_KEYS = new Set<string>(SALES_STATUSES.map((s) => s.key));

/** Outcomes a caller can log. NEW is the starting state, not an outcome. */
export const CALL_OUTCOMES = SALES_STATUSES.filter((s) => s.key !== "NEW");

export function isSalesStatus(value: string): value is SalesStatus {
  return STATUS_KEYS.has(value);
}

export function statusLabel(status: string): string {
  return SALES_STATUSES.find((s) => s.key === status)?.label ?? status;
}

export function statusTone(status: string): SalesTone {
  return SALES_STATUSES.find((s) => s.key === status)?.tone ?? "neutral";
}

/** Statuses still worth calling (shown in "Up next"). */
export const OPEN_STATUSES: SalesStatus[] = [
  "NEW",
  "NO_ANSWER",
  "VOICEMAIL",
  "CALLBACK",
  "INTERESTED",
];

/** Digits only, last 10 (drops a leading US "1"). "" when too short. */
export function phoneKey(raw: string | null | undefined): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length < 10) return "";
  return digits.slice(-10);
}

/** Pretty "(703) 931-1144" for 10 digits; otherwise the input trimmed. */
export function formatPhone(raw: string): string {
  const key = phoneKey(raw);
  if (!key) return raw.trim();
  return `(${key.slice(0, 3)}) ${key.slice(3, 6)}-${key.slice(6)}`;
}

/** tel: link target, +1 and the 10 digits. */
export function telHref(raw: string): string {
  const key = phoneKey(raw);
  return key ? `tel:+1${key}` : `tel:${raw.replace(/[^\d+]/g, "")}`;
}

// Main time zone per state. States split across zones use the zone most of
// their population is in, so treat the result as a guide, not a guarantee.
const STATE_TIME_ZONES: Record<string, string> = {
  AL: "America/Chicago", AK: "America/Anchorage", AZ: "America/Phoenix",
  AR: "America/Chicago", CA: "America/Los_Angeles", CO: "America/Denver",
  CT: "America/New_York", DE: "America/New_York", DC: "America/New_York",
  FL: "America/New_York", GA: "America/New_York", HI: "Pacific/Honolulu",
  ID: "America/Boise", IL: "America/Chicago", IN: "America/Indiana/Indianapolis",
  IA: "America/Chicago", KS: "America/Chicago", KY: "America/New_York",
  LA: "America/Chicago", ME: "America/New_York", MD: "America/New_York",
  MA: "America/New_York", MI: "America/Detroit", MN: "America/Chicago",
  MS: "America/Chicago", MO: "America/Chicago", MT: "America/Denver",
  NE: "America/Chicago", NV: "America/Los_Angeles", NH: "America/New_York",
  NJ: "America/New_York", NM: "America/Denver", NY: "America/New_York",
  NC: "America/New_York", ND: "America/Chicago", OH: "America/New_York",
  OK: "America/Chicago", OR: "America/Los_Angeles", PA: "America/New_York",
  RI: "America/New_York", SC: "America/New_York", SD: "America/Chicago",
  TN: "America/Chicago", TX: "America/Chicago", UT: "America/Denver",
  VT: "America/New_York", VA: "America/New_York", WA: "America/Los_Angeles",
  WV: "America/New_York", WI: "America/Chicago", WY: "America/Denver",
  PR: "America/Puerto_Rico",
};

export function stateTimeZone(state: string): string | null {
  return STATE_TIME_ZONES[state.trim().toUpperCase()] ?? null;
}

// Calling hours at the shop: 9am to 8pm, the call script's rule (stricter than
// the 8am to 9pm legal limit in Virginia and federal telemarketing rules).
export const CALL_WINDOW_START_HOUR = 9;
export const CALL_WINDOW_END_HOUR = 20;

export type CallWindow = {
  zone: string | null;
  localTime: string | null;
  ok: boolean | null;
};

export function callWindow(state: string, now: Date = new Date()): CallWindow {
  const zone = stateTimeZone(state);
  if (!zone) return { zone: null, localTime: null, ok: null };
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0") % 24;
  const localTime = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
  }).format(now);
  return {
    zone,
    localTime,
    ok: hour >= CALL_WINDOW_START_HOUR && hour < CALL_WINDOW_END_HOUR,
  };
}

// Telemarketers must re-check numbers against the National Do Not Call
// Registry at least every 31 days.
export const NATIONAL_DNC_CHECK_DAYS = 31;
export const NATIONAL_DNC_URL = "https://telemarketing.donotcall.gov";

export function needsNationalDncCheck(
  checkedAt: Date | null,
  now: Date = new Date(),
): boolean {
  if (!checkedAt) return true;
  return now.getTime() - checkedAt.getTime() > NATIONAL_DNC_CHECK_DAYS * 86_400_000;
}

// --- Importing the call list --------------------------------------------

export type ImportRow = {
  listNumber: number | null;
  priority: string;
  shopName: string;
  phone: string;
  phoneKey: string;
  city: string;
  state: string;
  address: string;
  website: string;
  status: SalesStatus | null;
  doNotCall: boolean;
  nationalDncCheckedAt: Date | null;
  spokeWith: string;
  interestedIn: string;
  followUpAt: Date | null;
  notes: string;
};

const HEADER_ALIASES: Record<string, string[]> = {
  listNumber: ["#", "no", "number", "row"],
  priority: ["priority"],
  shopName: ["shop", "shop name", "business", "business name", "name", "company"],
  phone: ["phone", "phone number", "telephone"],
  city: ["city", "town"],
  state: ["state", "st"],
  address: ["street address", "address", "street"],
  website: ["old website", "website", "site", "url"],
  status: ["status", "outcome", "result"],
  nationalDnc: ["on national dnc?", "on national dnc", "national dnc"],
  dncChecked: ["dnc checked (date)", "dnc checked", "dnc check date"],
  spokeWith: ["spoke with", "contact", "contact name"],
  interestedIn: ["interested in"],
  followUp: ["follow-up date", "follow up date", "follow up", "callback date"],
  notes: ["notes", "note", "comments"],
};

function normHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Map a free-text status from a spreadsheet to one of ours (null = none). */
export function mapSheetStatus(raw: string): SalesStatus | null {
  const s = raw.trim().toLowerCase();
  if (!s || s === "not called" || s === "new" || s === "-") return null;
  if (/(do not call|don'?t call|dnc|remove|stop calling|opt.?out)/.test(s)) {
    return "DO_NOT_CALL";
  }
  if (/(wrong|disconnected|dead|not in service|bad number)/.test(s)) {
    return "WRONG_NUMBER";
  }
  if (/(sold|signed up|paid|closed|won)/.test(s)) return "SOLD";
  if (/not interested|no thanks|declined|refused/.test(s)) return "NOT_INTERESTED";
  if (/interest/.test(s)) return "INTERESTED";
  if (/(call ?back|callback|follow|later)/.test(s)) return "CALLBACK";
  if (/(voicemail|vm|left message|message)/.test(s)) return "VOICEMAIL";
  if (/(no answer|busy|rang|no pick)/.test(s)) return "NO_ANSWER";
  return null;
}

/** Truthy spreadsheet cell ("yes", "y", "true", "x", "on dnc"). */
function cellYes(raw: string): boolean {
  return /^(y|yes|true|x|on|1|listed)/i.test(raw.trim());
}

/** Parse a date cell like 12/22/2026 or 2026-12-22 (noon UTC, no TZ drift). */
export function parseSheetDate(raw: string): Date | null {
  const s = raw.trim();
  if (!s) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return utcNoon(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s);
  if (m) {
    const year = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return utcNoon(year, +m[1], +m[2]);
  }
  return null;
}

function utcNoon(y: number, mo: number, d: number): Date | null {
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, mo - 1, d, 12));
  return date.getUTCMonth() === mo - 1 ? date : null;
}

export type ParseResult = { rows: ImportRow[]; skipped: number; error?: string };

/** Parse the call list CSV (the Google Sheet's "Call list" tab or similar). */
export function parseCallListCsv(text: string): ParseResult {
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: true,
  });
  const table = parsed.data.filter((r) => Array.isArray(r));
  const headerIndex = table.findIndex((r) =>
    r.some((c) => HEADER_ALIASES.phone.includes(normHeader(String(c ?? "")))),
  );
  if (headerIndex < 0) {
    return { rows: [], skipped: 0, error: "No Phone column found in the first rows." };
  }
  const header = table[headerIndex].map((c) => normHeader(String(c ?? "")));
  const col: Record<string, number> = {};
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const i = header.findIndex((h) => aliases.includes(h));
    if (i >= 0) col[field] = i;
  }
  if (col.shopName === undefined) {
    return { rows: [], skipped: 0, error: "No Shop / Business name column found." };
  }

  const rows: ImportRow[] = [];
  let skipped = 0;
  const seen = new Set<string>();
  for (const r of table.slice(headerIndex + 1)) {
    const get = (field: string) =>
      col[field] === undefined ? "" : String(r[col[field]] ?? "").trim();
    const shopName = get("shopName");
    const phone = get("phone");
    const key = phoneKey(phone);
    if (!shopName || !key || seen.has(key)) {
      skipped++;
      continue;
    }
    seen.add(key);
    const statusText = get("status");
    let status = mapSheetStatus(statusText);
    const onNationalDnc = cellYes(get("nationalDnc"));
    const doNotCall = status === "DO_NOT_CALL" || onNationalDnc;
    const dncCheckedDate = parseSheetDate(get("dncChecked"));
    const nationalDncCheckedAt =
      !onNationalDnc && /^no/i.test(get("nationalDnc")) ? dncCheckedDate : null;
    if (doNotCall) status = "DO_NOT_CALL";
    const num = Number.parseInt(get("listNumber"), 10);
    const statusNote =
      statusText && !status && !/^not called$/i.test(statusText)
        ? `Status in sheet: ${statusText}`
        : "";
    rows.push({
      listNumber: Number.isFinite(num) ? num : null,
      priority: get("priority").slice(0, 60),
      shopName: shopName.slice(0, 200),
      phone: phone.slice(0, 40),
      phoneKey: key,
      city: get("city").slice(0, 100),
      state: get("state").toUpperCase().slice(0, 20),
      address: get("address").slice(0, 200),
      website: get("website").slice(0, 300),
      status,
      doNotCall,
      nationalDncCheckedAt,
      spokeWith: get("spokeWith").slice(0, 200),
      interestedIn: get("interestedIn").slice(0, 200),
      followUpAt: parseSheetDate(get("followUp")),
      notes: [get("notes"), statusNote].filter(Boolean).join("\n").slice(0, 4000),
    });
  }
  return { rows, skipped };
}

/** Phone numbers from a "Do not call" tab (any column headed Phone). */
export function parseDoNotCallCsv(text: string): string[] {
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: true,
  });
  const table = parsed.data.filter((r) => Array.isArray(r));
  const headerIndex = table.findIndex((r) =>
    r.some((c) => normHeader(String(c ?? "")) === "phone"),
  );
  if (headerIndex < 0) return [];
  const i = table[headerIndex].findIndex(
    (c) => normHeader(String(c ?? "")) === "phone",
  );
  const keys = new Set<string>();
  for (const r of table.slice(headerIndex + 1)) {
    const key = phoneKey(String(r[i] ?? ""));
    if (key) keys.add(key);
  }
  return [...keys];
}

export type ExistingProspect = {
  id: string;
  phoneKey: string;
  callCount: number;
  doNotCall: boolean;
  notes: string;
};

export type ProspectData = Omit<ImportRow, "phoneKey" | "status" | "doNotCall"> & {
  status?: SalesStatus;
  doNotCall?: boolean;
};

export type ImportPlan = {
  creates: Array<ImportRow>;
  updates: Array<{ id: string; data: Partial<ProspectData> & { doNotCallAt?: Date } }>;
};

/**
 * Decide what an import does. Shop details always refresh. Call results from
 * the sheet (status, notes, spoke with, follow-up) only fill in a prospect no
 * one has logged a call on in the app yet, so the app's log is never
 * overwritten. A do-not-call mark is always applied and never removed.
 */
export function planImport(
  rows: ImportRow[],
  existing: ExistingProspect[],
  dncKeys: string[] = [],
  now: Date = new Date(),
): ImportPlan {
  const byKey = new Map(existing.map((e) => [e.phoneKey, e]));
  const dnc = new Set(dncKeys);
  const plan: ImportPlan = { creates: [], updates: [] };
  const touched = new Set<string>();

  for (const row of rows) {
    const doNotCall = row.doNotCall || dnc.has(row.phoneKey);
    const status = doNotCall ? "DO_NOT_CALL" : row.status;
    const current = byKey.get(row.phoneKey);
    if (!current) {
      plan.creates.push({ ...row, doNotCall, status });
      continue;
    }
    touched.add(row.phoneKey);
    const data: ImportPlan["updates"][number]["data"] = {
      listNumber: row.listNumber,
      priority: row.priority,
      shopName: row.shopName,
      phone: row.phone,
      city: row.city,
      state: row.state,
      address: row.address,
      website: row.website,
    };
    if (row.nationalDncCheckedAt) data.nationalDncCheckedAt = row.nationalDncCheckedAt;
    if (current.callCount === 0) {
      if (status) data.status = status;
      if (row.spokeWith) data.spokeWith = row.spokeWith;
      if (row.interestedIn) data.interestedIn = row.interestedIn;
      if (row.followUpAt) data.followUpAt = row.followUpAt;
      if (row.notes && !current.notes.includes(row.notes)) {
        data.notes = [current.notes, row.notes].filter(Boolean).join("\n");
      }
    }
    if (doNotCall && !current.doNotCall) {
      data.doNotCall = true;
      data.status = "DO_NOT_CALL";
      data.doNotCallAt = now;
    }
    plan.updates.push({ id: current.id, data });
  }

  // Numbers on the do-not-call tab that aren't rows in this import.
  for (const key of dnc) {
    const current = byKey.get(key);
    if (!current || touched.has(key) || current.doNotCall) continue;
    plan.updates.push({
      id: current.id,
      data: { doNotCall: true, status: "DO_NOT_CALL", doNotCallAt: now },
    });
  }
  return plan;
}

// --- Google links -------------------------------------------------------

/** The file id in a docs.google.com Sheet or Doc link, or null. */
export function googleFileId(
  link: string,
  kind: "spreadsheets" | "document",
): string | null {
  const m = new RegExp(
    `^https://docs\\.google\\.com/${kind}/d/([A-Za-z0-9_-]{20,100})(?:[/?#]|$)`,
  ).exec(link.trim());
  return m ? m[1] : null;
}

/** CSV export URL of one tab of a link-shared Google Sheet. */
export function googleSheetCsvUrl(fileId: string, tabName: string): string {
  return `https://docs.google.com/spreadsheets/d/${fileId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`;
}

/** Plain-text export URL of a link-shared Google Doc. */
export function googleDocTextUrl(fileId: string): string {
  return `https://docs.google.com/document/d/${fileId}/export?format=txt`;
}

/** CSV cell, quoted when needed and guarded against formula injection. */
export function csvCell(value: unknown): string {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
