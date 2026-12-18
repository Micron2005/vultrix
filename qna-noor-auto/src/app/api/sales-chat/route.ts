// AI sales assistant for the public site's chat widget. Off unless
// SALES_ASSISTANT_ENABLED=1 and SALES_ASSISTANT_ANTHROPIC_KEY are set; the
// widget falls back to its built-in keyword answers on any non-200 reply.

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  GENERAL_PRICE_USD,
  PERSONAL_BASIC_PRICE_USD,
  PRICE_USD,
  TRIAL_DAYS,
} from "@/lib/billing";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/branding";
import { getLandingConfig } from "@/lib/landing";
import {
  salesAssistantConfig,
  salesSystemPrompt,
  sanitizeSalesChat,
} from "@/lib/salesAssistant";

const Reply = z.object({
  reply: z.string(),
  wants_human: z.boolean(),
});

// Best-effort abuse limits. Serverless instances don't share memory, so set
// a monthly spend limit on the Anthropic key as the hard cap.
const WINDOW_MS = 10 * 60 * 1000;
const PER_IP_LIMIT = 20;
const hits = new Map<string, number[]>();
let day = "";
let dayCount = 0;

function allow(ip: string): boolean {
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    dayCount = 0;
    hits.clear();
  }
  const dailyCap = Number(process.env.SALES_ASSISTANT_DAILY_CAP ?? 500);
  if (dayCount >= dailyCap) return false;
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_IP_LIMIT) return false;
  recent.push(now);
  hits.set(ip, recent);
  dayCount++;
  return true;
}

export async function POST(req: Request) {
  const config = salesAssistantConfig();
  if (!config) return NextResponse.json({ error: "disabled" }, { status: 503 });

  const body = (await req.json().catch(() => null)) as { messages?: unknown } | null;
  const messages = sanitizeSalesChat(body?.messages);
  if (!messages) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  // Count only requests that would reach the model.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const landing = await getLandingConfig().catch(() => null);
  const system = salesSystemPrompt({
    brand: APP_NAME,
    trialDays: TRIAL_DAYS,
    autoPrice: PRICE_USD,
    businessPrice: GENERAL_PRICE_USD,
    personalPrice: PERSONAL_BASIC_PRICE_USD,
    personalInvoicesAddon: GENERAL_PRICE_USD - PERSONAL_BASIC_PRICE_USD,
    supportEmail: landing?.site.supportEmail || SUPPORT_EMAIL,
    phone: landing?.site.phone || null,
  });

  const client = new Anthropic({ apiKey: config.apiKey, timeout: 30_000, maxRetries: 1 });
  try {
    const response = await client.messages.parse({
      model: config.model,
      max_tokens: 2000,
      // The system prompt is identical for every visitor, so cache it.
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages,
      output_config: { effort: "low", format: zodOutputFormat(Reply) },
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return NextResponse.json({ error: "no_answer" }, { status: 502 });
    }
    return NextResponse.json({
      reply: response.parsed_output.reply.slice(0, 1200),
      wantsHuman: response.parsed_output.wants_human,
    });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`[sales-chat] Anthropic ${error.status}:`, error.message);
    } else {
      console.error("[sales-chat] error:", error);
    }
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }
}
