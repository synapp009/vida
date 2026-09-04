import type { PlanDraft, PlanInputs, TimeOfDay, ItemCategory } from "./types";
import { rngFromSeed, pick, shuffle } from "./util";

/**
 * Deterministic fallback "planner". When no LLM key is configured the app uses
 * this so the whole flow works offline. It builds a plausible, varied
 * day-by-day plan from the structured inputs. Deterministic per input seed so
 * repeat requests look stable, and `variant` (e.g. a refine instruction) mixes
 * in a different seed.
 */

interface Tmpl {
  title: string;
  desc: string;
  cat: ItemCategory;
  cost: [number, number];
  loc: string;
}

type Slot = "morning" | "afternoon" | "evening";

const INTEREST_BANK: Record<Slot, Record<string, string[]>> = {
  morning: {
    culture: [
      "Wander the old town of {d}",
      "Guided heritage walk in central {d}",
      "Morning at {d}'s main museum",
      "Visit the grand temple & gardens of {d}",
    ],
    food: [
      "Explore the morning market in {d}",
      "Local bakery & coffee crawl in {d}",
      "Cooking-class intro at a {d} kitchen school",
      "Street-food tasting start in {d}",
    ],
    adventure: [
      "Sunrise hike on the ridge above {d}",
      "Kayak or bike the river through {d}",
      "Half-day e-bike loop around {d}",
      "Guided canyon or trail adventure near {d}",
    ],
    nature: [
      "Morning walk through the parks of {d}",
      "Botanical gardens & lake stroll in {d}",
      "Scenic viewpoint loop above {d}",
      "Birdwatching at the reserve near {d}",
    ],
    relaxation: [
      "Slow coffee & riverside stroll in {d}",
      "Gentle morning yoga on a {d} terrace",
      "Read & unwind at a quiet {d} garden café",
      "Spa morning at a wellness house in {d}",
    ],
    shopping: [
      "Boutique & artisan shops of {d}",
      "Flea market treasure hunt in {d}",
      "Design district stroll through {d}",
      "Craft ateliers & studios in {d}",
    ],
    nightlife: [
      "Sleep in, then a lazy brunch in {d}",
      "Vinyl & vintage record stores of {d}",
      "Poolside morning before the night ahead in {d}",
    ],
    family: [
      "Family-friendly park & playgrounds in {d}",
      "Hands-on science or aquarium morning in {d}",
      "Pony ride or mini-train fun near {d}",
    ],
    romance: [
      "Sunrise picnic at a quiet {d} lookout",
      "Couples' photo walk through {d}",
      "Rose-garden and river bend stroll in {d}",
    ],
    sightsee: [
      "Iconic landmarks of {d}",
      "Panoramic viewpoint over {d}",
      "Old-town squares & lanes of {d}",
    ],
  },
  afternoon: {
    culture: [
      "Afternoon at {d}'s gallery quarter",
      "Story-rich walking tour of {d}'s districts",
      "Cathedral & palace interiors in {d}",
      "Folklore museum afternoon in {d}",
    ],
    food: [
      "Long local lunch at a beloved {d} eatery",
      "Food-market grazing in the heart of {d}",
      "Street-food walk with tastings in {d}",
      "Wine or tea tasting room in {d}",
    ],
    adventure: [
      "Afternoon zipline or ropes course near {d}",
      "Rock-climb or boulder session at a {d} gym",
      "Stand-up paddle on the bay at {d}",
      "Off-road or jeep loop around {d}",
    ],
    nature: [
      "Guided nature reserve trek near {d}",
      "Waterfall & forest loop outside {d}",
      "Coastal trail or cliff walk at {d}",
      "Island-hopping dinghy trip from {d}",
    ],
    relaxation: [
      "Long lunch, then a shaded siesta at a {d} café",
      "Riverside foot massage in {d}",
      "Afternoon at a thermal bath near {d}",
      "Slow gallery visit & tea in {d}",
    ],
    shopping: [
      "Market halls & souvenirs in {d}",
      "Shopping street crawl across {d}",
      "Local designers & boutiques of {d}",
      "Antique quarter browsing in {d}",
    ],
    nightlife: [
      "Golden-hour rooftop cocktail in {d}",
      "Bar hop warm-up in the lanes of {d}",
      "Live-music room matinee in {d}",
    ],
    family: [
      "Afternoon at the zoo or aquarium in {d}",
      "Interactive children's museum in {d}",
      "Family boat ride & ice cream at {d}",
    ],
    romance: [
      "Late lunch at a garden bistro in {d}",
      "Boat ride for two past {d}'s skyline",
      "Couples' pottery or art session in {d}",
    ],
    sightsee: [
      "District-to-district tour of {d}",
      "Historic harbor or riverside of {d}",
      "Hidden courtyards & viewpoints of {d}",
    ],
  },
  evening: {
    culture: [
      "Twilight open-air theatre or show in {d}",
      "Evening at a candle-lit concert hall in {d}",
      "Night tour of {d}'s illuminated landmarks",
    ],
    food: [
      "Dinner at a chef-led {d} kitchen table",
      "Evening tasting menu in old {d}",
      "Night market dinner crawl in {d}",
      "Cozy neighborhood dinner in {d}",
    ],
    adventure: [
      "Sunset paddle followed by BBQ near {d}",
      "Night hike or stargazing above {d}",
      "Dune or desert-style sunset tour near {d}",
    ],
    nature: [
      "Sunset picnic at a {d} viewpoint",
      "Evening wildlife or firefly walk near {d}",
      "Stargazing night at a dark spot above {d}",
    ],
    relaxation: [
      "Early, easy dinner & harbor walk in {d}",
      "Candlelit bath-house evening in {d}",
      "Sunset yoga on the beach near {d}",
    ],
    shopping: [
      "Evening browse of {d}'s night market",
      "Illuminated shopping streets of {d}",
      "Night bazaar gifts in {d}",
    ],
    nightlife: [
      "Live-music club night in {d}",
      "Cocktail bar circuit through {d}",
      "DJ set or jazz room in {d}",
      "Late-night rooftop dancing in {d}",
    ],
    family: [
      "Family dinner & gelato walk in {d}",
      "Evening puppet or magic show in {d}",
      "Board-game café family night in {d}",
    ],
    romance: [
      "Candlelit dinner for two in {d}",
      "Night-time bridge & skyline walk in {d}",
      "Rooftop dessert & toast above {d}",
    ],
    sightsee: [
      "Sunset city drive around {d}",
      "Illuminated old-town evening in {d}",
      "Observation-deck night views of {d}",
    ],
  },
};

const CATEGORY: Record<Slot, ItemCategory> = {
  morning: "activity",
  afternoon: "activity",
  evening: "food",
};

const DAY_TITLES = [
  "Arrival & first impressions",
  "Getting the lay of the land",
  "The {d} that surprised us",
  "Slow morning, deeper dive",
  "Off the main path",
  "Neighborhood day",
  "Best of {d} in one day",
  "Hidden gems & local life",
  "Markets, makers & memory-making",
  "Golden-hour grand finale",
  "One more taste of {d}",
  "Play day around {d}",
];

const STAY_DESC = "Handpicked central accommodation in {d}, a 5–10 min walk from the action. This is the estimated per-person nightly share.";
const FLIGHT_DESC = "Round-trip flights to {d}. Fares swing a lot — this is a planning placeholder to refine with an expert.";

function cityForDay(inputs: PlanInputs, day: number): string {
  const dests = inputs.destinations.length ? inputs.destinations : ["your destination"];
  if (dests.length === 1) return dests[0];
  const chunk = Math.max(1, Math.ceil((inputs.tripLengthDays || 5) / dests.length));
  const idx = Math.min(Math.floor((day - 1) / chunk), dests.length - 1);
  return dests[idx];
}

function dayCostFor(inputs: PlanInputs): { daily: number; nightly: number; flight: number } {
  const m = /(\d+)/.exec(inputs.budget || "");
  const daily = m ? clamp(Number(m[1]), 60, 900) : 200;
  const sharers = inputs.travelers && inputs.travelers >= 2 ? 2 : 1;
  const nightly = clamp((daily * 0.55) / sharers, 35, 260);
  const flight = clamp(320 + (daily % 7) * 35, 240, 820);
  return { daily, nightly, flight };
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function round5(n: number): number {
  return Math.max(5, Math.round(n / 5) * 5);
}

export function generateMockPlan(
  inputs: PlanInputs,
  opts: { variant?: string } = {}
): PlanDraft {
  const days = clamp(inputs.tripLengthDays || 5, 1, 30);
  const pace = inputs.pace || "Balanced";
  const interests = inputs.interests.length ? inputs.interests : ["culture", "food"];
  const seedBase =
    (inputs.destinations.join("|") || "anywhere") +
    "::" + days + "::" + pace + "::" + interests.join("|") +
    "::" + (inputs.budget || "") + (opts.variant ? "::v:" + opts.variant : "");
  const rng = rngFromSeed(seedBase);
  const finance = dayCostFor(inputs);

  const start = inputs.startDate ? new Date(inputs.startDate + "T00:00:00") : null;
  const dateOf = (d: number): string | null => {
    if (!start) return null;
    const dt = new Date(start);
    dt.setDate(start.getDate() + d - 1);
    return dt.toISOString().slice(0, 10);
  };

  const dayCount = inputs.destinations.length
    ? inputs.destinations.length
    : 1;
  const listed = inputs.destinations.join(days > 4 && dayCount > 1 ? " + " : " & ");

  const paceWord = pace === "Relaxed" ? "relaxed" : pace === "Fast-paced" ? "fast-paced" : "balanced";

  // Build each day.
  const planDays = [];
  for (let day = 1; day <= days; day++) {
    const city = cityForDay(inputs, day);
    const interest = interests[(day - 1) % interests.length];

    const items: PlanDraft["days"][number]["items"] = [];
    if (day === 1) {
      items.push({
        timeOfDay: "FLEX",
        title: `Arrive: flights to ${city}`,
        description: FLIGHT_DESC.replaceAll("{d}", city),
        category: "flight",
        estimatedCost: round5(finance.flight),
        location: city,
      });
    }

    const slots: Slot[] =
      pace === "Fast-paced" ? ["morning", "afternoon", "evening", "evening"] : ["morning", "afternoon", "evening"];

    slots.forEach((slot, idx) => {
      // Second "evening" in fast pace becomes a FLEX night-out pick.
      const actual: { slot: Slot; tod: TimeOfDay } =
        idx === 3 ? { slot: "evening", tod: "FLEX" } : { slot, tod: slot.toUpperCase() as TimeOfDay };
      const bank =
        INTEREST_BANK[actual.slot][interest] ?? INTEREST_BANK[actual.slot].sightsee;
      const bankShuffled = shuffle(rng, bank);
      const line = bankShuffled[(day + idx) % bankShuffled.length].replaceAll("{d}", city);
      const r = rng();
      const cost = round5(finance.daily * (0.08 + r * 0.3));
      const tod = actual.tod;
      const whenText =
        actual.slot === "morning"
          ? "Morning plan"
          : actual.slot === "afternoon"
          ? "Afternoon plan"
          : tod === "FLEX"
          ? "Late-night pick"
          : "Evening out";
      const isFoodEvening = /dinner|bbq|tast|market|meal|kitchen|gelato|supper|brunch|cocktail|breakfast/.test(
        line.toLowerCase()
      );
      items.push({
        timeOfDay: tod,
        title: line,
        description: `${whenText} in ${city}, shaped around ${interest.replace("-", " ")} vibes.`,
        category:
          tod === "EVENING" ? (isFoodEvening ? "food" : "activity") : CATEGORY[actual.slot],
        estimatedCost: cost,
        location: city,
      });
    });

    // Accommodation every night.
    items.push({
      timeOfDay: "FLEX",
      title: `Stay — central ${city}`,
      description: STAY_DESC.replaceAll("{d}", city),
      category: "stay",
      estimatedCost: round5(finance.nightly),
      location: city,
    });

    if (day === days) {
      items.push({
        timeOfDay: "FLEX",
        title: "Checkout & onward travel",
        description: `Wrap up in ${city} — leave buffer before flights, and confirm checkout times.`,
        category: "note",
        estimatedCost: 0,
        location: city,
      });
    }

    const titleBase = pick(rng, DAY_TITLES).replaceAll("{d}", city);
    planDays.push({
      dayNumber: day,
      date: dateOf(day),
      title: day === 1 ? `${titleBase} — ${city}` : titleBase,
      theme: interest,
      items,
    });
  }

  const destSentence =
    inputs.destinations.length > 1
      ? inputs.destinations.join(" and ")
      : inputs.destinations[0];
  const summary = `${days} ${paceWord} days across ${listed || "one dreamy place"}${inputs.travelers ? ` for ${inputs.travelers} traveler${inputs.travelers > 1 ? "s" : ""}` : ""}${inputs.budget ? ` on a ${inputs.budget.toLowerCase()} budget` : ""}. Built around ${interests.join(", ")} with breathing room to wander. All amounts are planning estimates per person.`;

  return {
    title: `${days}-day ${destSentence || "escape"}`,
    summary,
    currency: "USD",
    days: planDays,
  };
}
