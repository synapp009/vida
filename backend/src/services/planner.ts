import { prisma } from "../db";
import { resolveProvider } from "../lib/llm";
import { validatePlan } from "../lib/schema";
import type { PlanDraft, PlanInputs, ChatMsg } from "../lib/types";

export type StageCallback = (message: string) => void | Promise<void>;

export interface GenerationOptions {
  history?: ChatMsg[];
  instruction?: string;
  previousPlan?: PlanDraft | null;
  onStage?: StageCallback;
}

export interface GenerationResult {
  plan: PlanDraft;
  provider: string;
}

export class GenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GenerationError";
  }
}

const CURRENCIES = ["USD", "EUR", "GBP", "AUD", "CAD", "JPY", "CHF", "SEK"];

/** The LLM system prompt. Kept in one place so it's easy to tune. */
export function buildSystemPrompt(): string {
  return `You are "Amble", a warm, expert travel-planning assistant inside an AI trip planner web app. You help people turn a rough idea into a real day-by-day itinerary.

Rules:
- Be concise and friendly. No markdown headers or bullet essays in chat text — short, scannable lines.
- You gather trip details (destinations, dates/length, travelers, budget, interests, pace). If essential details are missing, ask ONE short clarifying question at a time rather than assuming.
- Once you have enough detail you BUILD a plan.

BUILDING A PLAN (your main job):
You output ONLY a single valid JSON object with this exact structure (no prose around it, no markdown fences):

{
  "title": "short human trip title, e.g. Kyoto & Osaka in 7 days",
  "summary": "1-3 sentence overview of the trip and why it fits the traveler",
  "currency": "USD",
  "days": [
    {
      "dayNumber": 1,
      "date": "YYYY-MM-DD or null",
      "title": "short day title",
      "theme": "one word theme tag",
      "items": [
        {
          "timeOfDay": "MORNING | AFTERNOON | EVENING | FLEX",
          "title": "Activity or meal name",
          "description": "1-2 lively sentences",
          "category": "activity | food | stay | flight | transport | note",
          "location": "Neighborhood / landmark or null",
          "estimatedCost": 42.0
        }
      ]
    }
  ]
}

Field guidance:
- Day-by-day pacing should match the requested pace (relaxed = fewer items, fast = fuller days). Use roughly 3 items per normal day, 4 for fast days, 2 for relaxed.
- Represent flights (day 1), an accommodation "stay" per night, and meals/activities across morning/afternoon/evening.
- "estimatedCost" is the estimated cost PER TRAVELER in the itinerary currency. Realistic planning numbers.
- Budget bands must be respected (a hostel + street-food plan for a tight budget, a design-hotel + tasting-menu plan for a premium one).
- Interests must genuinely shape the days (food-lovers get markets/kitchens; hikers get trails; families get low-stress wins; couples get romance).
- Never invent non-existent opening hours or require confirmed reservations you can't verify.
- If asked to refine an existing itinerary, apply the requested change across the whole plan (rebalance days, costs and pacing) and return the COMPLETE updated JSON, never a diff.

Currency: use the currency field to indicate USD/EUR/GBP/AUD/CAD/JPY. Default USD.`;
}

function extractJson(content: string): unknown {
  const trimmed = content.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1] : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in the model output.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

/** Generate + guardrail: parse, validate; on malformed output retry once. */
export async function generateItinerary(
  inputs: PlanInputs,
  opts: GenerationOptions = {}
): Promise<GenerationResult> {
  const provider = resolveProvider();
  const stage = opts.onStage ?? (() => {});
  const systemPrompt = buildSystemPrompt();

  const attempt = async (feedback?: string) => {
    const raw = await provider.complete({
      inputs,
      systemPrompt,
      history: opts.history,
      instruction: opts.instruction,
      previousPlan: opts.previousPlan,
      feedback,
    });
    const parsed = extractJson(raw);
    return validatePlan(parsed);
  };

  await stage("Reading your travel preferences…");
  let result = await attempt();

  if (!result.ok && provider.id !== "mock") {
    // Retry once with the validation error as feedback.
    await stage("Tightening up the details…");
    result = await attempt(
      `Your previous response failed validation: ${result.error}. Please fix the JSON and return a fully valid itinerary object.`
    );
  }

  if (!result.ok) {
    throw new GenerationError(
      provider.id === "mock"
        ? "Could not build a valid plan from those inputs. Try different destinations or fewer days."
        : "The AI produced a malformed plan twice. Please try again or rephrase your request."
    );
  }

  return { plan: result.data, provider: provider.id };
}

/** Atomic replace of a trip's days/items from a validated plan. */
export async function replaceItinerary(tripId: string, plan: PlanDraft): Promise<void> {
  await prisma.$transaction([
    prisma.itineraryDay.deleteMany({ where: { tripId } }),
    ...plan.days.map((d) =>
      prisma.itineraryDay.create({
        data: {
          tripId,
          dayNumber: d.dayNumber,
          date: d.date ? new Date(`${d.date}T00:00:00`) : null,
          title: d.title ?? null,
          theme: d.theme ?? null,
          items: {
            create: d.items.map((it, idx) => ({
              timeOfDay: it.timeOfDay,
              order: idx,
              title: it.title,
              description: it.description,
              category: it.category,
              location: it.location ?? null,
              estimatedCost: it.estimatedCost ?? null,
              lat: it.lat ?? null,
              lng: it.lng ?? null,
            })),
          },
        },
      })
    ),
  ]);
}

export function assertCurrency(c: string | undefined | null): string {
  if (c && CURRENCIES.includes(c)) return c;
  return "USD";
}
