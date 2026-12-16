import { z } from "zod";
import { db } from "@/lib/db";
import {
  parseDateTime,
  dateParamInTimeZone,
  formatWhen,
  type DateContext,
  DEFAULT_DATE_CONTEXT,
} from "./datetime";
import {
  createCalendarEventForOrg,
  deleteCalendarEventForOrg,
} from "@/lib/calendar";
import { createExpenseForOrg } from "@/lib/expenses";
import { createIncomeForOrg } from "@/lib/income";
import { createInventoryPart, adjustInventoryStock } from "@/lib/inventory";
import { notifyLowStockIfCrossed } from "@/lib/lowStock";
import { createNoteForOrg } from "@/lib/notes";
import { enabledFeatureSet } from "@/lib/features";
import { computeTotals } from "@/lib/totals";
import { loadAppliedShopFeesForROs } from "@/lib/shopFees";
import {
  parseLyrics,
  parseLyricsMeta,
  LyricsTextSchema,
  type LyricsMeta,
} from "@/lib/lyrics";

export type AssistantResult<T> = {
  data: T;
  confirmation: string;
  link?: { href: string; label: string };
};

const songSelectorSchema = z.object({
  id: z.string().trim().min(1).optional(),
  title: z.string().trim().min(1).optional(),
});

type SongSelector = z.input<typeof songSelectorSchema>;

async function findAssistantSong(orgId: string, selector: SongSelector) {
  const id = requireOrgId(orgId);
  const input = songSelectorSchema.parse(selector);
  if (!input.id && !input.title) throw new Error("Tell me the song title or ID.");
  return db.song.findFirst({
    where: {
      orgId: id,
      ...(input.id ? { id: input.id } : { title: input.title }),
    },
    include: {
      tasks: { orderBy: { sortOrder: "asc" } },
      ideas: { orderBy: { createdAt: "desc" }, take: 10 },
      practiceSessions: {
        where: { startedAt: { gte: new Date(Date.now() - 30 * 86400000) } },
        orderBy: { startedAt: "desc" },
        select: { durationSec: true, startedAt: true },
      },
      beats: {
        orderBy: { updatedAt: "desc" },
        select: { title: true, bpm: true, kit: true },
      },
    },
  });
}

export async function getAssistantSongs(orgId: string) {
  const id = requireOrgId(orgId);
  const songs = await db.song.findMany({
    where: { orgId: id },
    orderBy: [{ updatedAt: "desc" }, { sortOrder: "asc" }],
    include: {
      tasks: { select: { done: true } },
      practiceSessions: {
        orderBy: { startedAt: "desc" },
        take: 1,
        select: { startedAt: true },
      },
    },
  });
  return {
    data: songs.map((song) => ({
      id: song.id,
      title: song.title,
      stage: song.stage,
      key: song.musicalKey,
      bpm: song.bpm,
      hasLyrics: Boolean(song.lyrics?.trim()),
      taskProgress: `${song.tasks.filter((task) => task.done).length}/${song.tasks.length}`,
      lastPracticedAt: song.practiceSessions[0]?.startedAt ?? null,
    })),
    confirmation: `Found ${songs.length} song${songs.length === 1 ? "" : "s"}.`,
  };
}

export async function getAssistantSong(
  orgId: string,
  selector: SongSelector,
) {
  const song = await findAssistantSong(orgId, selector);
  if (!song) throw new Error("I couldn't find that song.");
  const meta = parseLyricsMeta(song.lyricsMeta);
  const lines = parseLyrics(song.lyrics ?? "")
    .filter((line): line is Extract<typeof line, { kind: "line" }> => line.kind === "line")
    .map((line) => ({
      text: line.text,
      syllables: line.syllables,
      bars: meta.lines[line.text]?.bars ?? null,
      note: meta.lines[line.text]?.note ?? null,
    }));
  return {
    data: {
      id: song.id,
      title: song.title,
      stage: song.stage,
      key: song.musicalKey,
      bpm: song.bpm,
      genre: song.genre,
      collaborators: song.collaborators,
      notes: song.notes,
      lyrics: song.lyrics,
      tasks: song.tasks.map(({ id, stage, label, done, sortOrder }) => ({
        id,
        stage,
        label,
        done,
        sortOrder,
      })),
      lines,
      ideas: song.ideas.map((idea) => ({
        title: idea.title,
        text: idea.body,
      })),
      practiceLast30Days: {
        minutes: Math.round(
          song.practiceSessions.reduce((sum, session) => sum + session.durationSec, 0) / 60,
        ),
        sessions: song.practiceSessions.length,
      },
      beats: song.beats,
    },
    confirmation: `Loaded ${song.title}.`,
  };
}

export async function saveAssistantSongLyrics(
  orgId: string,
  selector: SongSelector,
  lyrics: string,
) {
  const song = await findAssistantSong(orgId, selector);
  if (!song) throw new Error("I couldn't find that song.");
  LyricsTextSchema.parse(lyrics);
  const existing = parseLyricsMeta(song.lyricsMeta);
  const lineTexts = new Set(
    parseLyrics(lyrics)
      .filter((line): line is Extract<typeof line, { kind: "line" }> => line.kind === "line")
      .map((line) => line.text),
  );
  const lines = Object.fromEntries(
    Object.entries(existing.lines).filter(([text]) => lineTexts.has(text)),
  );
  const lyricsMeta: LyricsMeta = { v: 1, lines };
  await db.song.update({ where: { id: song.id }, data: { lyrics, lyricsMeta: JSON.stringify(lyricsMeta) } });
  return {
    data: { id: song.id, title: song.title },
    confirmation: `Saved lyrics for ${song.title}.`,
  };
}

export async function setAssistantLyricNote(
  orgId: string,
  selector: SongSelector,
  line: string,
  note: string,
) {
  const song = await findAssistantSong(orgId, selector);
  if (!song) throw new Error("I couldn't find that song.");
  const lyricLines = parseLyrics(song.lyrics ?? "").filter(
    (item): item is Extract<typeof item, { kind: "line" }> => item.kind === "line",
  );
  const exact = lyricLines.find((item) => item.text === line);
  const matched = exact ?? lyricLines.find(
    (item) => item.text.toLowerCase() === line.toLowerCase(),
  );
  if (!matched) throw new Error("I couldn't find that lyric line.");
  const meta = parseLyricsMeta(song.lyricsMeta);
  const current = meta.lines[matched.text] ?? {};
  const trimmedNote = note.trim().slice(0, 300);
  meta.lines[matched.text] = {
    ...current,
    ...(trimmedNote ? { note: trimmedNote } : {}),
  };
  if (!trimmedNote) delete meta.lines[matched.text].note;
  await db.song.update({
    where: { id: song.id },
    data: { lyricsMeta: JSON.stringify(meta) },
  });
  return {
    data: { title: song.title, line: matched.text, note: trimmedNote || null },
    confirmation: `Saved the phrasing note for “${matched.text}”.`,
  };
}

export async function logAssistantPractice(
  orgId: string,
  minutes: number,
  selector?: SongSelector,
  bpm?: number,
  notes?: string,
) {
  const id = requireOrgId(orgId);
  const song = selector ? await findAssistantSong(id, selector) : null;
  if (selector && !song) throw new Error("I couldn't find that song.");
  const duration = Math.max(1, Math.min(240, Math.round(minutes)));
  const session = await db.practiceSession.create({
    data: {
      orgId: id,
      songId: song?.id,
      startedAt: new Date(Date.now() - duration * 60_000),
      durationSec: duration * 60,
      bpm: bpm ?? null,
      notes: notes?.trim().slice(0, 1000) || null,
    },
  });
  return {
    data: { id: session.id, minutes: duration, song: song?.title ?? null },
    confirmation: `Logged ${duration} minutes${song ? ` for ${song.title}` : ""}.`,
  };
}

const orgIdSchema = z.string().trim().min(1, "Organization is required.");
const dateInputSchema = z.union([z.date(), z.string().trim().min(1)]);
const optionalText = z.preprocess(
  (value) => (
    value == null || (typeof value === "string" && value.trim() === "")
      ? undefined
      : value
  ),
  z.string().trim().min(1),
).optional();
const optionalDateInputSchema = z.preprocess(
  (value) => (
    value == null || (typeof value === "string" && value.trim() === "")
      ? undefined
      : value
  ),
  dateInputSchema,
).optional();
const optionalNumber = (schema: z.ZodType<number>) => z.preprocess(
  (value) => (
    value == null || (typeof value === "string" && value.trim() === "")
      ? undefined
      : value
  ),
  schema,
).optional();

/**
 * Context passed to date-aware assistant actions so relative expressions like
 * "tomorrow at 9am" resolve against the user's clock/timezone.
 */
export type AssistantContext = DateContext;

function resolveDate(
  value: Date | string,
  label: string,
  ctx: AssistantContext,
): Date {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new Error(`Invalid ${label}.`);
    return value;
  }
  const parsed = parseDateTime(value, ctx);
  if (!parsed) {
    throw new Error(`I couldn't understand the ${label} "${value}".`);
  }
  return parsed;
}

function requireOrgId(orgId: string): string {
  return orgIdSchema.parse(orgId);
}

const inventoryPartSchema = z.object({
  name: z.string().trim().min(1),
  partNumber: optionalText,
  description: optionalText,
  category: optionalText,
  unit: optionalText,
  location: optionalText,
  source: optionalText,
  cost: optionalNumber(z.coerce.number().finite().nonnegative()),
  price: optionalNumber(z.coerce.number().finite().nonnegative()),
  openingQuantity: optionalNumber(z.coerce.number().finite().nonnegative()).default(0),
  reorderLevel: optionalNumber(z.coerce.number().finite().nonnegative()).default(0),
});

export type CreateInventoryPartArgs = z.input<typeof inventoryPartSchema>;

export async function createAssistantInventoryPart(
  orgId: string,
  args: CreateInventoryPartArgs,
): Promise<AssistantResult<{ id: string; name: string; quantity: number }>> {
  const id = requireOrgId(orgId);
  const input = inventoryPartSchema.parse(args);
  const existingParts = await db.part.findMany({
    where: { orgId: id },
    orderBy: { updatedAt: "desc" },
  });
  const normalizedName = input.name.toLowerCase();
  const existing = existingParts.find(
    (part) => part.name.toLowerCase() === normalizedName,
  );
  if (existing) {
    const details = await db.part.update({
      where: { id: existing.id },
      data: {
        ...(input.cost !== undefined ? { costPrice: input.cost } : {}),
        ...(input.price !== undefined ? { unitPrice: input.price } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
      },
    });
    const updated = input.openingQuantity
      ? await adjustInventoryStock(id, details.id, input.openingQuantity, "RECEIVE")
      : details;
    return {
      data: { id: updated.id, name: updated.name, quantity: updated.qtyOnHand },
      confirmation: input.openingQuantity
        ? `Added ${input.openingQuantity} ${updated.name} — now ${updated.qtyOnHand} in stock.`
        : `${updated.name} is already in inventory with ${updated.qtyOnHand} in stock.`,
      link: { href: `/inventory/${updated.id}`, label: "Open part" },
    };
  }
  const part = await createInventoryPart(
    id,
    {
      name: input.name,
      partNumber: input.partNumber,
      description: input.description,
      category: input.category,
      unit: input.unit,
      location: input.location,
      source: input.source,
      costPrice: input.cost,
      unitPrice: input.price,
      reorderLevel: input.reorderLevel,
    },
    input.openingQuantity,
  );
  return {
    data: { id: part.id, name: part.name, quantity: part.qtyOnHand },
    confirmation: `Created ${part.name} with ${part.qtyOnHand} in stock.`,
    link: { href: `/inventory/${part.id}`, label: "Open part" },
  };
}

const adjustInventorySchema = z
  .object({
    partId: optionalText,
    partName: optionalText,
    delta: z.coerce.number().finite().refine((value) => value !== 0),
    reason: z.enum(["RECEIVE", "ADJUST"]).default("ADJUST"),
    note: optionalText,
  })
  .refine((value) => value.partId || value.partName, {
    message: "A part id or name is required.",
  });

export type AdjustInventoryArgs = z.input<typeof adjustInventorySchema>;

export async function adjustAssistantInventory(
  orgId: string,
  args: AdjustInventoryArgs,
): Promise<
  AssistantResult<{ id: string; name: string; delta: number; quantity: number }>
> {
  const id = requireOrgId(orgId);
  const input = adjustInventorySchema.parse(args);
  let part = input.partId
    ? await db.part.findFirst({
        where: { id: input.partId, orgId: id },
      })
    : null;

  if (!part && input.partName) {
    const candidates = await db.part.findMany({
      where: { orgId: id },
      orderBy: { createdAt: "asc" },
    });
    const name = input.partName.toLowerCase();
    part = candidates.find((candidate) => candidate.name.toLowerCase() === name) ?? null;
  }

  if (!part) {
    if (!input.partName || input.delta < 0) {
      throw new Error("Inventory part not found.");
    }
    part = await createInventoryPart(id, { name: input.partName });
  }

  const updated = await adjustInventoryStock(
    id,
    part.id,
    input.delta,
    input.reason,
    input.note,
  );
  if (input.delta < 0) {
    await notifyLowStockIfCrossed(part.id, part.qtyOnHand);
  }
  const direction = input.delta > 0 ? "Added" : "Removed";
  return {
    data: {
      id: updated.id,
      name: updated.name,
      delta: input.delta,
      quantity: updated.qtyOnHand,
    },
    confirmation: `${direction} ${Math.abs(input.delta)} ${updated.name} — now ${updated.qtyOnHand} in stock.`,
    link: { href: `/inventory/${updated.id}`, label: "Open part" },
  };
}

const incomeSchema = z.object({
  amount: z.coerce.number().finite().positive(),
  receivedAt: optionalDateInputSchema,
  source: z.string().trim().min(1),
  frequency: z.enum(["ONE_TIME", "WEEKLY", "BIWEEKLY", "MONTHLY"]).default("ONE_TIME"),
  note: optionalText,
});

export type AddIncomeArgs = z.input<typeof incomeSchema>;

export async function addAssistantIncome(
  orgId: string,
  args: AddIncomeArgs,
  ctx: AssistantContext = DEFAULT_DATE_CONTEXT,
): Promise<AssistantResult<{ id: string; amount: number; source: string }>> {
  const id = requireOrgId(orgId);
  const input = incomeSchema.parse(args);
  const org = await db.organization.findUnique({
    where: { id },
    select: { accountType: true, features: true },
  });
  if (!org) throw new Error("Organization not found.");
  const features = enabledFeatureSet(org);
  if (!features.has("financials") || features.has("invoices")) {
    throw new Error("Income logging is not available for this account.");
  }
  const receivedAt = input.receivedAt
    ? resolveDate(input.receivedAt, "received date", ctx)
    : new Date();
  const income = await createIncomeForOrg(id, {
    amount: input.amount,
    receivedAt,
    source: input.source,
    frequency: input.frequency,
    note: input.note,
  });
  return {
    data: { id: income.id, amount: income.amount, source: income.source },
    confirmation: `Logged $${income.amount.toFixed(2)} income from ${income.source} on ${formatWhen(receivedAt, ctx, true)}.`,
    link: { href: "/expenses", label: "Open Financials" },
  };
}

const expenseSchema = z.object({
  amount: z.coerce.number().finite().positive(),
  paidAt: optionalDateInputSchema,
  category: z.string().trim().min(1).default("MISC"),
  vendor: optionalText,
  reference: optionalText,
  method: optionalText,
  note: optionalText,
});

export type AddExpenseArgs = z.input<typeof expenseSchema>;

export async function addAssistantExpense(
  orgId: string,
  args: AddExpenseArgs,
  ctx: AssistantContext = DEFAULT_DATE_CONTEXT,
): Promise<AssistantResult<{ id: string; amount: number; category: string }>> {
  const id = requireOrgId(orgId);
  const input = expenseSchema.parse(args);
  const paidAt = input.paidAt
    ? resolveDate(input.paidAt, "paid date", ctx)
    : new Date();
  const expense = await createExpenseForOrg(id, {
    amount: input.amount,
    paidAt,
    category: input.category.toUpperCase(),
    vendor: input.vendor,
    reference: input.reference,
    method: input.method,
    note: input.note,
  });
  return {
    data: { id: expense.id, amount: expense.amount, category: expense.category },
    confirmation: `Logged $${expense.amount.toFixed(2)} expense${expense.vendor ? ` for ${expense.vendor}` : ""} on ${formatWhen(paidAt, ctx, true)}.`,
    link: { href: "/expenses", label: "Open Financials" },
  };
}

const UNTITLED_NOTE = "Untitled note";

const noteSchema = z.object({
  title: optionalText,
  details: optionalText,
  tags: optionalText,
  category: optionalText,
});

export type AddNoteArgs = z.input<typeof noteSchema>;

export async function addAssistantNote(
  orgId: string,
  args: AddNoteArgs,
): Promise<AssistantResult<{ id: string; title: string; needsTitle: boolean }>> {
  const id = requireOrgId(orgId);
  const input = noteSchema.parse(args);
  const providedTitle = input.title?.trim();
  const needsTitle = !providedTitle;
  const note = await createNoteForOrg(id, {
    title: providedTitle || UNTITLED_NOTE,
    fix: input.details,
    tags: input.tags,
    category: input.category,
  });
  return {
    data: { id: note.id, title: note.title, needsTitle },
    confirmation: needsTitle
      ? "Saved the note (no title yet)."
      : `Added note “${note.title}”.`,
    link: { href: `/notes/${note.id}`, label: "Open note" },
  };
}

const updateNoteSchema = z
  .object({
    noteId: optionalText,
    title: optionalText,
    details: optionalText,
    category: optionalText,
  })
  .refine((value) => value.title || value.details || value.category, {
    message: "A new title, details, or category are required.",
  });

export type UpdateNoteArgs = z.input<typeof updateNoteSchema>;

export async function updateAssistantNote(
  orgId: string,
  args: UpdateNoteArgs,
): Promise<AssistantResult<{ id: string; title: string }>> {
  const id = requireOrgId(orgId);
  const input = updateNoteSchema.parse(args);
  let note = input.noteId
    ? await db.repairNote.findFirst({ where: { id: input.noteId, orgId: id } })
    : null;
  if (!note) {
    // Fall back to the most recently touched note — handles "call it X" right
    // after saving an untitled note.
    note = await db.repairNote.findFirst({
      where: { orgId: id },
      orderBy: { updatedAt: "desc" },
    });
  }
  if (!note) throw new Error("There's no note to update yet.");
  const updated = await db.repairNote.update({
    where: { id: note.id },
    data: {
      ...(input.title ? { title: input.title.trim() } : {}),
      ...(input.details ? { fix: input.details } : {}),
      ...(input.category ? { category: input.category } : {}),
    },
  });
  return {
    data: { id: updated.id, title: updated.title },
    confirmation: input.title
      ? `Renamed the note to “${updated.title}”.`
      : `Updated the note “${updated.title}”.`,
    link: { href: `/notes/${updated.id}`, label: "Open note" },
  };
}

const readNoteSchema = z.object({
  title: z.string().trim().min(1),
});

export type ReadNoteArgs = z.input<typeof readNoteSchema>;

export async function readAssistantNote(
  orgId: string,
  args: ReadNoteArgs,
): Promise<AssistantResult<{ id: string; title: string; body: string }>> {
  const id = requireOrgId(orgId);
  const input = readNoteSchema.parse(args);
  const title = input.title.toLowerCase();
  const notes = await db.repairNote.findMany({
    where: { orgId: id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      fix: true,
      symptom: true,
      diagnosis: true,
      partsNotes: true,
      tags: true,
    },
  });
  const exact = notes.filter((note) => note.title.toLowerCase() === title);
  const matches = exact.length > 0
    ? exact
    : notes.filter((note) => note.title.toLowerCase().includes(title));
  const note = matches[0];
  if (!note) {
    return {
      data: { id: "", title: input.title, body: "" },
      confirmation: `I couldn't find a note titled '${input.title}'.`,
    };
  }
  const body = note.fix?.trim() || [
    note.symptom && `Symptom: ${note.symptom.trim()}`,
    note.diagnosis && `Diagnosis: ${note.diagnosis.trim()}`,
    note.partsNotes && `Parts: ${note.partsNotes.trim()}`,
    note.tags && `Tags: ${note.tags.trim()}`,
  ].filter(Boolean).join(". ");
  const content = body || "This note has no contents.";
  return {
    data: { id: note.id, title: note.title, body: content },
    confirmation: `Note '${note.title}': ${content}`,
  };
}

const calendarEventSchema = z.object({
  title: z.string().trim().min(1),
  startsAt: dateInputSchema,
  endsAt: optionalDateInputSchema,
  allDay: z.boolean().default(false),
  isReminder: z.boolean().default(false),
  notes: optionalText,
});

export type AddCalendarEventArgs = z.input<typeof calendarEventSchema>;

export async function addAssistantCalendarEvent(
  orgId: string,
  args: AddCalendarEventArgs,
  ctx: AssistantContext = DEFAULT_DATE_CONTEXT,
): Promise<AssistantResult<{ id: string; title: string; startsAt: Date }>> {
  const id = requireOrgId(orgId);
  const input = calendarEventSchema.parse(args);
  const event = await createCalendarEventForOrg(id, {
    title: input.title,
    startsAt: resolveDate(input.startsAt, "start date", ctx),
    endsAt: input.endsAt ? resolveDate(input.endsAt, "end date", ctx) : null,
    allDay: input.allDay,
    isReminder: input.isReminder,
    notes: input.notes,
  });
  return {
    data: { id: event.id, title: event.title, startsAt: event.startsAt },
    confirmation: `Added ${event.isReminder ? "reminder" : "event"} “${event.title}” — ${formatWhen(event.startsAt, ctx, event.allDay)}.`,
    link: {
      href: `/appointments?view=day&date=${dateParamInTimeZone(event.startsAt, ctx.timezone)}`,
      label: "Open in Calendar",
    },
  };
}

const removeCalendarEventSchema = z.object({
  title: z.string().trim().min(1),
  date: optionalText,
});

export type RemoveCalendarEventArgs = z.input<typeof removeCalendarEventSchema>;

export async function removeAssistantCalendarEvent(
  orgId: string,
  args: RemoveCalendarEventArgs,
  ctx: AssistantContext = DEFAULT_DATE_CONTEXT,
): Promise<AssistantResult<{ id: string; title: string; startsAt: Date }>> {
  const id = requireOrgId(orgId);
  const input = removeCalendarEventSchema.parse(args);
  const from = ctx.now;
  const events = await db.calendarEvent.findMany({
    where: {
      orgId: id,
      startsAt: { gte: from },
    },
    orderBy: { startsAt: "asc" },
  });
  const title = input.title.toLowerCase();
  const exactMatches = events.filter((event) => event.title.toLowerCase() === title);
  const titleMatches = exactMatches.length > 0
    ? exactMatches
    : events.filter((event) => event.title.toLowerCase().includes(title));
  let matches = titleMatches;
  if (input.date) {
    const date = resolveDate(input.date, "event date", ctx);
    const targetDate = dateParamInTimeZone(date, ctx.timezone);
    matches = titleMatches.filter(
      (event) => dateParamInTimeZone(event.startsAt, ctx.timezone) === targetDate,
    );
  }
  const event = matches[0];
  if (!event) {
    return {
      data: { id: "", title: input.title, startsAt: from },
      confirmation: input.date
        ? `I couldn't find an upcoming event titled '${input.title}' on ${input.date}.`
        : `I couldn't find an upcoming event titled '${input.title}'.`,
    };
  }
  await deleteCalendarEventForOrg(id, event.id);
  return {
    data: { id: event.id, title: event.title, startsAt: event.startsAt },
    confirmation: `Removed “${event.title}” on ${formatWhen(event.startsAt, ctx, event.allDay)}.`,
    link: { href: "/appointments", label: "Open in Calendar" },
  };
}

const periodSchema = z.object({
  from: optionalDateInputSchema,
  to: optionalDateInputSchema,
});

export type PeriodArgs = z.input<typeof periodSchema>;

type FinancialSummary = {
  from: Date;
  to: Date;
  moneyIn: number;
  moneyOut: number;
  net: number;
  source: "income" | "payments";
};

function resolvePeriod(
  input: z.output<typeof periodSchema>,
  ctx: AssistantContext,
): { from: Date; to: Date } {
  const now = ctx.now;
  const from = input.from
    ? resolveDate(input.from, "period start", ctx)
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = input.to ? resolveDate(input.to, "period end", ctx) : now;
  if (to < from) throw new Error("Period end must be after period start.");
  return { from, to };
}

export async function getAssistantFinancialSummary(
  orgId: string,
  args: PeriodArgs = {},
  ctx: AssistantContext = DEFAULT_DATE_CONTEXT,
): Promise<AssistantResult<FinancialSummary>> {
  const id = requireOrgId(orgId);
  const { from, to } = resolvePeriod(periodSchema.parse(args), ctx);
  const org = await db.organization.findUnique({
    where: { id },
    select: { accountType: true, features: true },
  });
  if (!org) throw new Error("Organization not found.");
  const hasInvoices = enabledFeatureSet(org).has("invoices");
  const [expenses, moneyIn] = await Promise.all([
    db.expense.findMany({
      where: { orgId: id, paidAt: { gte: from, lte: to } },
      select: { amount: true },
    }),
    hasInvoices
      ? db.payment.findMany({
          where: {
            orgId: id,
            paidAt: { gte: from, lte: to },
            repairOrder: { deletedAt: null },
          },
          select: { amount: true },
        })
      : db.income.findMany({
          where: { orgId: id, receivedAt: { gte: from, lte: to } },
          select: { amount: true },
        }),
  ]);
  const moneyInTotal = moneyIn.reduce((sum, row) => sum + row.amount, 0);
  const moneyOut = expenses.reduce((sum, row) => sum + row.amount, 0);
  return {
    data: {
      from,
      to,
      moneyIn: moneyInTotal,
      moneyOut,
      net: moneyInTotal - moneyOut,
      source: hasInvoices ? "payments" : "income",
    },
    confirmation: `Money in is $${moneyInTotal.toFixed(2)}, money out is $${moneyOut.toFixed(2)}, and net is $${(moneyInTotal - moneyOut).toFixed(2)}.`,
  };
}

type InventorySummary = {
  totalParts: number;
  parts: Array<{ id: string; name: string; quantity: number; reorderLevel: number }>;
  lowStock: Array<{ id: string; name: string; quantity: number; reorderLevel: number }>;
};

export async function getAssistantInventoryOverview(
  orgId: string,
): Promise<AssistantResult<InventorySummary>> {
  const id = requireOrgId(orgId);
  const parts = await db.part.findMany({
    where: { orgId: id, archived: false },
    orderBy: { name: "asc" },
    select: { id: true, name: true, qtyOnHand: true, reorderLevel: true },
  });
  const lowStock = parts
    .filter((part) => part.qtyOnHand <= part.reorderLevel)
    .map((part) => ({
      id: part.id,
      name: part.name,
      quantity: part.qtyOnHand,
      reorderLevel: part.reorderLevel,
    }));
  return {
    data: {
      totalParts: parts.length,
      parts: parts.map((part) => ({
        id: part.id,
        name: part.name,
        quantity: part.qtyOnHand,
        reorderLevel: part.reorderLevel,
      })),
      lowStock,
    },
    confirmation:
      lowStock.length === 0
        ? `${parts.length} inventory parts are stocked; none are low.`
        : `${lowStock.length} inventory part${lowStock.length === 1 ? " is" : "s are"} low in stock.`,
  };
}

const upcomingSchema = z.object({
  from: optionalDateInputSchema,
  limit: optionalNumber(z.coerce.number().int().positive().max(50)).default(10),
});

export type UpcomingEventsArgs = z.input<typeof upcomingSchema>;

export async function getAssistantUpcomingEvents(
  orgId: string,
  args: UpcomingEventsArgs = {},
  ctx: AssistantContext = DEFAULT_DATE_CONTEXT,
): Promise<
  AssistantResult<
    Array<{
      id: string;
      title: string;
      startsAt: Date;
      endsAt: Date | null;
      allDay: boolean;
      isReminder: boolean;
      notes: string | null;
    }>
  >
> {
  const id = requireOrgId(orgId);
  const input = upcomingSchema.parse(args);
  const from = input.from ? resolveDate(input.from, "start date", ctx) : ctx.now;
  const events = await db.calendarEvent.findMany({
    where: { orgId: id, startsAt: { gte: from } },
    orderBy: { startsAt: "asc" },
    take: input.limit,
  });
  return {
    data: events,
    confirmation:
      events.length === 0
        ? "There are no upcoming calendar events."
        : `You have ${events.length} upcoming calendar event${events.length === 1 ? "" : "s"}.`,
  };
}

const reportsSchema = periodSchema;

export type ReportsSummaryArgs = z.input<typeof reportsSchema>;

export async function getAssistantReportsSummary(
  orgId: string,
  args: ReportsSummaryArgs = {},
  ctx: AssistantContext = DEFAULT_DATE_CONTEXT,
): Promise<
  AssistantResult<{
    from: Date;
    to: Date;
    revenue: number;
    partsCost: number;
    expenses: number;
    netProfit: number;
    accountsReceivable: number;
    openRepairOrders: number;
    invoicedRepairOrders: number;
  }>
> {
  const id = requireOrgId(orgId);
  const { from, to } = resolvePeriod(reportsSchema.parse(args), ctx);
  const [allROs, payments, expenses, openRepairOrders, invoicedRepairOrders] =
    await Promise.all([
      db.repairOrder.findMany({
        where: { orgId: id },
        include: {
          customer: true,
          laborLines: true,
          partLines: { include: { part: true } },
          feeLines: true,
          payments: true,
        },
      }),
      db.payment.findMany({
        where: {
          orgId: id,
          paidAt: { gte: from, lte: to },
          repairOrder: { deletedAt: null },
        },
        select: { amount: true },
      }),
      db.expense.findMany({
        where: { orgId: id, paidAt: { gte: from, lte: to } },
        select: { amount: true },
      }),
      db.repairOrder.count({
        where: { orgId: id, status: { in: ["ESTIMATE", "IN_PROGRESS", "COMPLETED"] } },
      }),
      db.repairOrder.count({ where: { orgId: id, status: "INVOICED" } }),
    ]);
  const arCandidates = allROs.filter((ro) => ro.status === "INVOICED");
  const arFees = await loadAppliedShopFeesForROs(
    id,
    arCandidates.map((ro) => {
      const totals = computeTotals(ro);
      return {
        id: ro.id,
        partsSubtotal: totals.partsSubtotal,
        laborSubtotal: totals.laborSubtotal,
      };
    }),
  );
  const accountsReceivable = arCandidates.reduce((sum, ro) => {
    const total = computeTotals({
      ...ro,
      shopFees: arFees.get(ro.id) ?? [],
    }).total;
    const paid = ro.payments.reduce((paidTotal, payment) => paidTotal + payment.amount, 0);
    return sum + Math.max(0, total - paid);
  }, 0);
  const partsCost = allROs
    .filter((ro) => ro.openedAt >= from && ro.openedAt <= to)
    .flatMap((ro) => ro.partLines)
    .reduce((sum, line) => {
      const cost = line.costPrice ?? line.part?.costPrice ?? null;
      return cost == null ? sum : sum + line.quantity * cost;
    }, 0);
  const revenue = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const expenseTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const netProfit = revenue - partsCost - expenseTotal;
  return {
    data: {
      from,
      to,
      revenue,
      partsCost,
      expenses: expenseTotal,
      netProfit,
      accountsReceivable,
      openRepairOrders,
      invoicedRepairOrders,
    },
    confirmation: `Reports show $${revenue.toFixed(2)} revenue, $${expenseTotal.toFixed(2)} expenses, and $${netProfit.toFixed(2)} net profit.`,
  };
}
