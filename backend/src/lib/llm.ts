import { config, googleConfigured } from "../config";
import type { PlanDraft, PlanInputs, ChatMsg } from "./types";
import { generateMockPlan } from "./mockPlanner";

/**
 * Modular LLM layer. `getPlannerProvider()` returns the active provider so the
 * AI backend can be swapped without touching route or service code.
 *
 * - "mock"  → deterministic offline planner (used when no API key is set)
 * - "openai"→ any OpenAI-compatible `/chat/completions` endpoint
 *   (override with LLM_BASE_URL + LLM_MODEL to point at other providers)
 */

export interface ItineraryRequest {
  inputs: PlanInputs;
  systemPrompt: string;
  history?: ChatMsg[];
  /** Natural-language change request (refine flow). */
  instruction?: string;
  /** Existing plan rendered as JSON context when refining. */
  previousPlan?: PlanDraft | null;
  /** Validation feedback sent back for the retry attempt. */
  feedback?: string;
}

export interface LLMProvider {
  readonly id: string;
  /** Returns a raw JSON string describing the itinerary (parsed upstream). */
  complete(req: ItineraryRequest): Promise<string>;
}

// ---------------------------------------------------------------------------
// OpenAI-compatible provider (works with OpenAI, OpenRouter, Ollama, LM Studio…)
// ---------------------------------------------------------------------------
class OpenAIProvider implements LLMProvider {
  readonly id = "openai";

  async complete(req: ItineraryRequest): Promise<string> {
    const key = config.openaiApiKey;
    if (!key) throw new Error("LLM provider 'openai' requested but no OPENAI_API_KEY / LLM_API_KEY is set.");

    const messages: Array<{ role: string; content: string }> = [
      { role: "system", content: req.systemPrompt },
    ];
    for (const m of req.history ?? []) {
      messages.push({ role: m.role === "assistant" ? "assistant" : "user", content: m.content });
    }
    if (req.previousPlan) {
      messages.push({
        role: "user",
        content:
          "Here is the CURRENT itinerary as JSON. Apply the user's request to it and return the full updated itinerary JSON:\n" +
          JSON.stringify(req.previousPlan),
      });
    }
    if (req.instruction) {
      messages.push({
        role: "user",
        content: `User's change request: "${req.instruction}". Return ONLY the updated itinerary JSON.`,
      });
    }
    if (req.feedback) {
      messages.push({
        role: "user",
        content: `Validation feedback from the last attempt: ${req.feedback}. Return ONLY corrected, valid itinerary JSON.`,
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    let res: Response;
    try {
      res = await fetch(`${config.llmBaseUrl}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: config.llmModel,
          messages,
          temperature: 0.6,
          response_format: { type: "json_object" },
          max_tokens: 4200,
        }),
      });
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`LLM request failed (${res.status}): ${body.slice(0, 300)}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("LLM returned an empty response.");
    return content;
  }
}

// ---------------------------------------------------------------------------
// Deterministic mock provider
// ---------------------------------------------------------------------------
class MockProvider implements LLMProvider {
  readonly id = "mock";

  async complete(req: ItineraryRequest): Promise<string> {
    const plan = generateMockPlan(req.inputs, {
      variant: req.instruction ? `refine:${req.instruction}` : undefined,
    });
    return JSON.stringify(plan);
  }
}

export function resolveProvider(): LLMProvider {
  const want = config.llmProvider;
  if (want === "mock") return new MockProvider();
  if (want === "openai") return new OpenAIProvider();
  // auto
  return config.openaiApiKey ? new OpenAIProvider() : new MockProvider();
}

/** True when the live planner (not the offline mock) is in use. */
export function livePlannerActive(): boolean {
  const p = resolveProvider();
  return p.id !== "mock";
}

export { googleConfigured };
