import { z } from "zod";
import type { PlanDraft } from "./types";

/**
 * Guardrail layer: the LLM returns free-form JSON. Before we persist anything
 * we (1) sanitize common quirks (string numbers, lowercase enums, alias
 * categories) and (2) validate strictly against a zod schema. Routes retry once
 * with error feedback when this fails, then give up gracefully.
 */

const itemCategorySchema = z.enum([
  "activity",
  "food",
  "stay",
  "flight",
  "transport",
  "note",
]);

const timeOfDaySchema = z.enum(["MORNING", "AFTERNOON", "EVENING", "FLEX"]);

const itemSchema = z.object({
  timeOfDay: timeOfDaySchema,
  title: z.string().min(1).max(160),
  description: z.string().max(800).default(""),
  category: itemCategorySchema.default("activity"),
  location: z.string().max(200).nullable().optional(),
  estimatedCost: z.number().min(0).max(1000000).nullable().optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
});

const daySchema = z.object({
  dayNumber: z.number().int().min(1).max(60),
  date: z.string().nullable().optional(),
  title: z.string().max(160).nullable().optional(),
  theme: z.string().max(200).nullable().optional(),
  items: z.array(itemSchema).min(1).max(12),
});

export const planSchema = z.object({
  title: z.string().min(1).max(160),
  summary: z.string().max(1200).default(""),
  currency: z.enum(["USD", "EUR", "GBP", "AUD", "CAD", "JPY", "CHF", "SEK"]).default("USD"),
  days: z.array(daySchema).min(1).max(60),
});

const CATEGORY_ALIASES: Record<string, string> = {
  meal: "food",
  restaurant: "food",
  dining: "food",
  hotel: "stay",
  lodging: "stay",
  accommodation: "stay",
  transportation: "transport",
  transit: "transport",
  activity: "activity",
  sightseeing: "activity",
  visit: "activity",
  note: "note",
  tip: "note",
  flight: "flight",
  train: "transport",
};

const CANONICAL_CATEGORIES = new Set([
  "activity",
  "food",
  "stay",
  "flight",
  "transport",
  "note",
]);

const TIME_ALIASES: Record<string, string> = {
  morning: "MORNING",
  afternoon: "AFTERNOON",
  evening: "EVENING",
  night: "EVENING",
  any: "FLEX",
  flexible: "FLEX",
  allday: "FLEX",
  "all-day": "FLEX",
  overnight: "FLEX",
};

const CANONICAL_TIMES = new Set(["MORNING", "AFTERNOON", "EVENING", "FLEX"]);

/** Normalize numbers that may arrive as strings, nulls, or empty strings. */
function toNumber(v: unknown): unknown {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[$,€£¥]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : undefined;
}

/** Clean up the raw parsed JSON before validation. */
export function sanitizePlan(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const obj = raw as Record<string, unknown>;
  const days = Array.isArray(obj.days) ? obj.days : [];
  return {
    ...obj,
    title: typeof obj.title === "string" && obj.title.trim() ? obj.title : undefined,
    summary:
      typeof obj.summary === "string" && obj.summary.trim() ? obj.summary : undefined,
    days: days
      .filter((d): d is Record<string, unknown> => !!d && typeof d === "object")
      .map((d) => ({
        ...d,
        dayNumber: toNumber(d.dayNumber),
        items: Array.isArray(d.items)
          ? d.items
              .filter((i): i is Record<string, unknown> => !!i && typeof i === "object")
              .map((i) => {
                const catRaw = String(i.category ?? "").toLowerCase().replace(/[^a-z]/g, "");
                const cat = CANONICAL_CATEGORIES.has(catRaw)
                  ? catRaw
                  : (CATEGORY_ALIASES[catRaw] ?? "activity");
                const tRaw = String(i.timeOfDay ?? "").toLowerCase().replace(/[^a-z-]/g, "");
                const t = CANONICAL_TIMES.has(tRaw.toUpperCase())
                  ? tRaw.toUpperCase()
                  : (TIME_ALIASES[tRaw] ?? "FLEX");
                return {
                  ...i,
                  timeOfDay: t,
                  category: cat,
                  title: typeof i.title === "string" ? i.title.trim() : undefined,
                  estimatedCost: toNumber(i.estimatedCost ?? i.estimated_cost),
                  location:
                    typeof i.location === "string" && i.location.trim()
                      ? i.location.trim()
                      : undefined,
                };
              })
          : [],
      })),
  };
}

export type ValidationResult =
  | { ok: true; data: PlanDraft }
  | { ok: false; error: string };

/** Sanitize + validate. Never throws. */
export function validatePlan(raw: unknown): ValidationResult {
  try {
    const cleaned = sanitizePlan(raw);
    const parsed = planSchema.parse(cleaned);
    const days = parsed.days
      .filter((d) => d.dayNumber >= 1)
      .sort((a, b) => a.dayNumber - b.dayNumber)
      .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
    // Re-sort items within a day so morning → afternoon → evening.
    const orderRank = { MORNING: 0, AFTERNOON: 1, EVENING: 2, FLEX: 3 } as const;
    for (const day of days) {
      day.items.sort(
        (a, b) => orderRank[a.timeOfDay] - orderRank[b.timeOfDay]
      );
    }
    return {
      ok: true,
      data: {
        title: parsed.title,
        summary: parsed.summary,
        currency: parsed.currency,
        days,
      },
    };
  } catch (e) {
    const msg =
      e instanceof z.ZodError
        ? e.issues
            .slice(0, 8)
            .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
            .join("; ")
        : String(e);
    return { ok: false, error: msg.slice(0, 600) };
  }
}
