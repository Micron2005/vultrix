"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  callWindow,
  googleDocTextUrl,
  googleFileId,
  googleSheetCsvUrl,
  isSalesStatus,
  parseCallListCsv,
  parseDoNotCallCsv,
  needsNationalDncCheck,
  phoneKey,
  planImport,
  SCRIPT_DOC_KEY,
  SCRIPT_KEY,
  SHEET_KEY,
  type SalesStatus,
} from "@/lib/salesCalls";
import { requireSalesCaller, requireSalesManager } from "@/lib/salesCallsAccess";


const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

function go(path: string, params: Record<string, string> = {}): never {
  const qs = new URLSearchParams(params).toString();
  redirect(`${path}${qs ? `?${qs}` : ""}`);
}

function text(formData: FormData, key: string, max: number): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

/** yyyy-mm-dd from a date input, stored at noon UTC so the day never shifts. */
function dateInput(formData: FormData, key: string): Date | null | "bad" {
  const raw = String(formData.get(key) ?? "").trim();
  if (!raw) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!m) return "bad";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
  return Number.isNaN(d.getTime()) ? "bad" : d;
}

async function loadProspect(orgId: string, id: string) {
  const prospect = await db.salesProspect.findFirst({ where: { id, orgId } });
  if (!prospect) go("/calls", { error: "That shop isn't on the list." });
  return prospect;
}

/** Next shop in the "Up next" queue that's inside calling hours. */
async function nextProspectId(orgId: string, excludeId: string) {
  const now = new Date();
  const candidates = await db.salesProspect.findMany({
    where: {
      orgId,
      doNotCall: false,
      id: { not: excludeId },
      status: { in: ["NEW", "NO_ANSWER", "VOICEMAIL"] },
      OR: [{ followUpAt: null }, { followUpAt: { lte: now } }],
      // Skip anything someone called in the last 2 hours.
      AND: [
        {
          OR: [
            { lastCalledAt: null },
            { lastCalledAt: { lt: new Date(now.getTime() - 2 * 3600_000) } },
          ],
        },
      ],
    },
    orderBy: [{ callCount: "asc" }, { listNumber: "asc" }, { createdAt: "asc" }],
    select: { id: true, state: true },
    take: 300,
  });
  return candidates.find((c) => callWindow(c.state, now).ok !== false)?.id ?? null;
}

export async function logCall(formData: FormData) {
  const me = await requireSalesCaller();
  const id = text(formData, "prospectId", 60);
  const prospect = await loadProspect(me.orgId, id);
  const outcome = text(formData, "outcome", 40);
  const back = `/calls/${prospect.id}`;
  if (!isSalesStatus(outcome) || outcome === "NEW") {
    go(back, { error: "Pick what happened on the call." });
  }
  if (prospect.doNotCall && outcome !== "DO_NOT_CALL") {
    go(back, { error: "This shop asked not to be called. Don't call it." });
  }
  if (outcome !== "DO_NOT_CALL" && needsNationalDncCheck(prospect.nationalDncCheckedAt)) {
    go(back, { error: "Check the number on the National Do Not Call Registry first." });
  }
  const followUp = dateInput(formData, "followUpAt");
  if (followUp === "bad") go(back, { error: "Follow-up date isn't valid." });

  const note = text(formData, "note", 4000);
  const spokeWith = text(formData, "spokeWith", 200);
  const interestedIn = text(formData, "interestedIn", 200);
  const budget = text(formData, "budget", 100);
  const now = new Date();
  const closed: SalesStatus[] = ["SOLD", "NOT_INTERESTED", "WRONG_NUMBER", "DO_NOT_CALL"];

  await db.$transaction([
    db.salesCall.create({
      data: {
        orgId: me.orgId,
        prospectId: prospect.id,
        userId: me.id,
        callerName: me.username,
        outcome,
        note,
      },
    }),
    db.salesProspect.update({
      where: { id: prospect.id },
      data: {
        status: outcome,
        callCount: { increment: 1 },
        lastCalledAt: now,
        lastCallerName: me.username,
        followUpAt: closed.includes(outcome) ? null : followUp ?? (outcome === "CALLBACK" ? prospect.followUpAt : null),
        ...(spokeWith ? { spokeWith } : {}),
        ...(interestedIn ? { interestedIn } : {}),
        ...(budget ? { budget } : {}),
        ...(outcome === "DO_NOT_CALL" && !prospect.doNotCall
          ? { doNotCall: true, doNotCallAt: now }
          : {}),
      },
    }),
  ]);

  revalidatePath("/calls");
  if (formData.get("next") === "1") {
    const nextId = await nextProspectId(me.orgId, prospect.id);
    if (nextId) go(`/calls/${nextId}`, { saved: "1" });
    go("/calls", { saved: "1", empty: "1" });
  }
  go(back, { saved: "1" });
}

/** Record a National Do Not Call Registry lookup for this number. */
export async function recordNationalDncCheck(formData: FormData) {
  const me = await requireSalesCaller();
  const prospect = await loadProspect(me.orgId, text(formData, "prospectId", 60));
  const result = text(formData, "result", 20);
  const back = `/calls/${prospect.id}`;
  const now = new Date();
  if (result === "clear") {
    await db.salesProspect.update({
      where: { id: prospect.id },
      data: { nationalDncCheckedAt: now },
    });
  } else if (result === "listed") {
    await db.$transaction([
      db.salesCall.create({
        data: {
          orgId: me.orgId,
          prospectId: prospect.id,
          userId: me.id,
          callerName: me.username,
          outcome: "DO_NOT_CALL",
          note: "Listed on the National Do Not Call Registry. Not called.",
        },
      }),
      db.salesProspect.update({
        where: { id: prospect.id },
        data: {
          doNotCall: true,
          doNotCallAt: now,
          status: "DO_NOT_CALL",
          followUpAt: null,
        },
      }),
    ]);
  } else {
    go(back, { error: "Pick what the registry said." });
  }
  revalidatePath("/calls");
  go(back, { saved: "1" });
}

export async function saveProspectNotes(formData: FormData) {
  const me = await requireSalesCaller();
  const prospect = await loadProspect(me.orgId, text(formData, "prospectId", 60));
  const followUp = dateInput(formData, "followUpAt");
  const back = `/calls/${prospect.id}`;
  if (followUp === "bad") go(back, { error: "Follow-up date isn't valid." });
  await db.salesProspect.update({
    where: { id: prospect.id },
    data: {
      notes: text(formData, "notes", 8000),
      spokeWith: text(formData, "spokeWith", 200),
      interestedIn: text(formData, "interestedIn", 200),
      budget: text(formData, "budget", 100),
      followUpAt: followUp,
    },
  });
  revalidatePath("/calls");
  go(back, { saved: "1" });
}

/** Owner/manager only: take a shop off the do-not-call list (e.g. marked by mistake). */
export async function clearDoNotCall(formData: FormData) {
  const me = await requireSalesManager();
  const prospect = await loadProspect(me.orgId, text(formData, "prospectId", 60));
  const reason = text(formData, "reason", 500);
  const back = `/calls/${prospect.id}`;
  if (!reason) go(back, { error: "Say why it's being cleared (e.g. marked by mistake)." });
  await db.$transaction([
    db.salesCall.create({
      data: {
        orgId: me.orgId,
        prospectId: prospect.id,
        userId: me.id,
        callerName: me.username,
        outcome: "DNC_CLEARED",
        note: reason,
      },
    }),
    db.salesProspect.update({
      where: { id: prospect.id },
      data: { doNotCall: false, doNotCallAt: null, status: "NEW" },
    }),
  ]);
  revalidatePath("/calls");
  go(back, { saved: "1" });
}

export async function addProspect(formData: FormData) {
  const me = await requireSalesCaller();
  const shopName = text(formData, "shopName", 200);
  const phone = text(formData, "phone", 40);
  const key = phoneKey(phone);
  if (!shopName || !key) {
    go("/calls/new", { error: "Shop name and a 10-digit phone number are required." });
  }
  const existing = await db.salesProspect.findUnique({
    where: { orgId_phoneKey: { orgId: me.orgId, phoneKey: key } },
    select: { id: true },
  });
  if (existing) go(`/calls/${existing.id}`, { error: "That number is already on the list." });
  const created = await db.salesProspect.create({
    data: {
      orgId: me.orgId,
      shopName,
      phone,
      phoneKey: key,
      city: text(formData, "city", 100),
      state: text(formData, "state", 20).toUpperCase(),
      address: text(formData, "address", 200),
      website: text(formData, "website", 300),
      notes: text(formData, "notes", 4000),
    },
  });
  revalidatePath("/calls");
  go(`/calls/${created.id}`, { saved: "1" });
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Google answered ${res.status}`);
  const body = await res.text();
  if (body.length > MAX_IMPORT_BYTES) throw new Error("File is too big");
  if (/^\s*<!doctype html|^\s*<html/i.test(body)) {
    throw new Error("Google asked for a sign-in. Share the file as 'Anyone with the link'.");
  }
  return body;
}

export async function importCallList(formData: FormData) {
  const me = await requireSalesManager();
  const link = text(formData, "sheetUrl", 500);
  const file = formData.get("file");
  let csv = "";
  let dncCsv = "";

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMPORT_BYTES) go("/calls/import", { error: "That file is over 5 MB." });
    csv = await file.text();
  } else if (link) {
    const fileId = googleFileId(link, "spreadsheets");
    if (!fileId) go("/calls/import", { error: "Paste a docs.google.com/spreadsheets link." });
    const tab = text(formData, "tab", 100) || "Call list";
    try {
      csv = await fetchText(googleSheetCsvUrl(fileId, tab));
    } catch (e) {
      go("/calls/import", { error: `Couldn't read the sheet: ${e instanceof Error ? e.message : "error"}` });
    }
    try {
      dncCsv = await fetchText(googleSheetCsvUrl(fileId, "Do not call"));
    } catch {
      dncCsv = "";
    }
    await db.shopSetting.upsert({
      where: { orgId_key: { orgId: me.orgId, key: SHEET_KEY } },
      create: { orgId: me.orgId, key: SHEET_KEY, value: link },
      update: { value: link },
    });
  } else {
    go("/calls/import", { error: "Paste the Google Sheet link or pick a CSV file." });
  }

  const parsed = parseCallListCsv(csv);
  if (parsed.error) go("/calls/import", { error: parsed.error });
  const dncEntries = dncCsv ? parseDoNotCallCsv(dncCsv) : [];

  const existing = await db.salesProspect.findMany({
    where: { orgId: me.orgId },
    select: {
      id: true,
      phoneKey: true,
      callCount: true,
      doNotCall: true,
      notes: true,
      nationalDncCheckedAt: true,
    },
  });
  const plan = planImport(parsed.rows, existing, dncEntries, new Date(), parsed.columns);

  if (plan.creates.length) {
    await db.salesProspect.createMany({
      data: plan.creates.map((row) => ({
        orgId: me.orgId,
        listNumber: row.listNumber,
        priority: row.priority,
        shopName: row.shopName,
        phone: row.phone,
        phoneKey: row.phoneKey,
        city: row.city,
        state: row.state,
        address: row.address,
        website: row.website,
        status: row.status ?? "NEW",
        doNotCall: row.doNotCall,
        doNotCallAt: row.doNotCall ? new Date() : null,
        nationalDncCheckedAt: row.nationalDncCheckedAt,
        spokeWith: row.spokeWith,
        interestedIn: row.interestedIn,
        followUpAt: row.followUpAt,
        notes: row.notes,
      })),
      skipDuplicates: true,
    });
  }
  for (let i = 0; i < plan.updates.length; i += 25) {
    await db.$transaction(
      plan.updates.slice(i, i + 25).flatMap((u) => {
        const where = { id: u.id, orgId: me.orgId };
        const ops = [];
        if (Object.keys(u.details).length) {
          ops.push(db.salesProspect.updateMany({ where, data: u.details }));
        }
        // Only while no call is logged, checked as it's written.
        if (Object.keys(u.sheetResults).length) {
          ops.push(
            db.salesProspect.updateMany({
              where: { ...where, callCount: 0, doNotCall: false },
              data: u.sheetResults,
            }),
          );
        }
        if (u.nationalDncCheckedAt) {
          ops.push(
            db.salesProspect.updateMany({
              where: {
                ...where,
                OR: [
                  { nationalDncCheckedAt: null },
                  { nationalDncCheckedAt: { lt: u.nationalDncCheckedAt } },
                ],
              },
              data: { nationalDncCheckedAt: u.nationalDncCheckedAt },
            }),
          );
        }
        if (u.doNotCallAt) {
          ops.push(
            db.salesProspect.updateMany({
              where: { ...where, doNotCall: false },
              data: {
                doNotCall: true,
                doNotCallAt: u.doNotCallAt,
                status: "DO_NOT_CALL",
                followUpAt: null,
              },
            }),
          );
        }
        return ops;
      }),
    );
  }

  revalidatePath("/calls");
  go("/calls/import", {
    imported: String(plan.creates.length),
    updated: String(plan.updates.length),
    skipped: String(parsed.skipped),
    dnc: String(dncEntries.length),
  });
}

export async function saveScript(formData: FormData) {
  const me = await requireSalesManager();
  const docUrl = text(formData, "docUrl", 500);
  let script = String(formData.get("script") ?? "").slice(0, 100_000);

  if (formData.get("fromDoc") === "1") {
    const fileId = googleFileId(docUrl, "document");
    if (!fileId) go("/calls/script", { edit: "1", error: "Paste a docs.google.com/document link." });
    try {
      script = (await fetchText(googleDocTextUrl(fileId))).replace(/^\uFEFF/, "").slice(0, 100_000);
    } catch (e) {
      go("/calls/script", { edit: "1", error: `Couldn't read the Doc: ${e instanceof Error ? e.message : "error"}` });
    }
  }

  await db.$transaction([
    db.shopSetting.upsert({
      where: { orgId_key: { orgId: me.orgId, key: SCRIPT_KEY } },
      create: { orgId: me.orgId, key: SCRIPT_KEY, value: script },
      update: { value: script },
    }),
    db.shopSetting.upsert({
      where: { orgId_key: { orgId: me.orgId, key: SCRIPT_DOC_KEY } },
      create: { orgId: me.orgId, key: SCRIPT_DOC_KEY, value: docUrl },
      update: { value: docUrl },
    }),
  ]);
  revalidatePath("/calls/script");
  go("/calls/script", { saved: "1" });
}
