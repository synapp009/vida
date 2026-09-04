/** Canonical types shared between the LLM contract, mock planner and persistence. */

export interface PlanInputs {
  destinations: string[];
  tripLengthDays: number | null;
  /** ISO date string, e.g. "2026-09-10" or null when the user only gives a length. */
  startDate: string | null;
  travelers: number | null;
  /** Human label of chosen budget band, e.g. "Moderate ($150–$250/day)". */
  budget: string | null;
  interests: string[];
  /** Relaxed | Balanced | Fast-paced */
  pace: string | null;
  /** e.g. Honeymoon, Family trip, Solo, Birthday, null */
  occasion: string | null;
}

export type TimeOfDay = "MORNING" | "AFTERNOON" | "EVENING" | "FLEX";
export type ItemCategory =
  | "activity"
  | "food"
  | "stay"
  | "flight"
  | "transport"
  | "note";

export interface DayItemDraft {
  timeOfDay: TimeOfDay;
  title: string;
  description: string;
  category: ItemCategory;
  location?: string | null;
  /** Estimated cost per traveler, in `currency`. */
  estimatedCost?: number | null;
  lat?: number | null;
  lng?: number | null;
}

export interface DayDraft {
  dayNumber: number;
  /** ISO date string if a start date was provided. */
  date?: string | null;
  title?: string | null;
  theme?: string | null;
  items: DayItemDraft[];
}

/** Structured itinerary produced by the AI (or the deterministic fallback). */
export interface PlanDraft {
  title: string;
  summary: string;
  currency: string;
  days: DayDraft[];
}

export interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}
