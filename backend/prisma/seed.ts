/**
 * Seed script — creates 8 sample trips (with full itineraries) so the landing
 * page and sample views have content on first run. Idempotent: wipes prior
 * sample trips and recreates them.
 *
 * Run: npm run db:seed  (from repo root)  →  tsx prisma/seed.ts
 */
import { prisma } from "../src/db";
import { generateMockPlan } from "../src/lib/mockPlanner";
import { toStrArray } from "../src/lib/util";
import type { PlanInputs } from "../src/lib/types";

interface SampleCfg {
  title: string;
  summary: string;
  imageSeed: string;
  inputs: PlanInputs;
  variant: string;
}

const BUDGET = {
  cozy: "Cozy ($100–$175/day)",
  comfortable: "Comfortable ($175–$275/day)",
  premium: "Premium ($275–$450/day)",
  luxe: "Luxe ($450+/day)",
};

const SAMPLES: SampleCfg[] = [
  {
    title: "Lisbon in 5 Days: Hills, Pastéis & Fado",
    summary:
      "A warm, walkable 5 days across Alfama and Bairro Alto — sunset miradouros, tram rides, fresh pastéis de nata and fado nights. Best in spring or early autumn.",
    imageSeed: "amble-lisbon",
    inputs: {
      destinations: ["Lisbon"],
      tripLengthDays: 5,
      startDate: null,
      travelers: 2,
      budget: BUDGET.comfortable,
      interests: ["culture", "food", "relaxation"],
      pace: "Balanced",
      occasion: null,
    },
    variant: "sample-lisbon",
  },
  {
    title: "Kyoto & Osaka in 7 Days: Temples, Trains & Street Food",
    summary:
      "Seven days split between Japan's most atmospheric old capital and its boldest food city — tea houses, torii gates, neon alleys and one perfect ryokan night.",
    imageSeed: "amble-kyoto",
    inputs: {
      destinations: ["Kyoto", "Osaka"],
      tripLengthDays: 7,
      startDate: null,
      travelers: 2,
      budget: BUDGET.comfortable,
      interests: ["culture", "food", "nature"],
      pace: "Balanced",
      occasion: null,
    },
    variant: "sample-kyoto",
  },
  {
    title: "Banff & Lake Louise in 6 Days: Rockies Reset",
    summary:
      "Six active days in the Canadian Rockies — sunrise paddles on turquoise lakes, ridge hikes, wildlife drives and hot-spring evenings under big skies.",
    imageSeed: "amble-banff",
    inputs: {
      destinations: ["Banff", "Lake Louise"],
      tripLengthDays: 6,
      startDate: null,
      travelers: 2,
      budget: BUDGET.comfortable,
      interests: ["adventure", "nature", "relaxation"],
      pace: "Fast-paced",
      occasion: null,
    },
    variant: "sample-banff",
  },
  {
    title: "Paris for Two in 4 Days: Romance, Art & Long Lunches",
    summary:
      "A slow four days for two — early Louvre mornings, picnic-supply runs at Marché d'Aligre, candlelit dinners and aimless wanderings along the Seine.",
    imageSeed: "amble-paris",
    inputs: {
      destinations: ["Paris"],
      tripLengthDays: 4,
      startDate: null,
      travelers: 2,
      budget: BUDGET.premium,
      interests: ["romance", "culture", "food"],
      pace: "Relaxed",
      occasion: "Honeymoon",
    },
    variant: "sample-paris",
  },
  {
    title: "Bali Family Adventure in 8 Days: Rice Fields to Reefs",
    summary:
      "A kid-tested 8 days across Ubud and the coast — monkey forests, rice-terrace bikes, turtle snorkeling and plenty of pool-and-gelato time for everyone.",
    imageSeed: "amble-bali",
    inputs: {
      destinations: ["Ubud", "Bali"],
      tripLengthDays: 8,
      startDate: null,
      travelers: 4,
      budget: BUDGET.comfortable,
      interests: ["family", "adventure", "nature"],
      pace: "Relaxed",
      occasion: "Family trip",
    },
    variant: "sample-bali-family",
  },
  {
    title: "Cape Town in 6 Days: Coast, Winelands & Table Mountain",
    summary:
      "Six days at the foot of Africa — cable-car sunrises, penguin beaches at Boulders, a Stellenbosch wine day and brave-braai dinners over the ocean.",
    imageSeed: "amble-cape-town",
    inputs: {
      destinations: ["Cape Town", "Stellenbosch"],
      tripLengthDays: 6,
      startDate: null,
      travelers: 2,
      budget: BUDGET.comfortable,
      interests: ["adventure", "food", "culture"],
      pace: "Balanced",
      occasion: null,
    },
    variant: "sample-cape-town",
  },
  {
    title: "Tokyo with Tweens in 5 Days: Arcades, Ramen & Robots",
    summary:
      "Five electric days designed around curious 10-to-13-year-olds — teamLab, arcade towers, a ramen crawl, a ghibli-ish afternoon and one very big toy store.",
    imageSeed: "amble-tokyo",
    inputs: {
      destinations: ["Tokyo"],
      tripLengthDays: 5,
      startDate: null,
      travelers: 4,
      budget: BUDGET.comfortable,
      interests: ["family", "food", "shopping"],
      pace: "Fast-paced",
      occasion: "Family trip",
    },
    variant: "sample-tokyo-family",
  },
  {
    title: "Tuscany Slow Road Trip in 7 Days: Hills, Wine & Vinyards",
    summary:
      "A week winding between Florence, Siena and Val d'Orcia — hill-town mornings, long farmhouse lunches, olive-oil tastings and a vineyard stay at the end.",
    imageSeed: "amble-tuscany",
    inputs: {
      destinations: ["Florence", "Siena", "Val d'Orcia"],
      tripLengthDays: 7,
      startDate: null,
      travelers: 2,
      budget: BUDGET.premium,
      interests: ["food", "culture", "romance"],
      pace: "Relaxed",
      occasion: "Honeymoon",
    },
    variant: "sample-tuscany",
  },
];

const COVER = (seed: string, w = 1200, h = 800) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

async function main() {
  console.log("🌱  Seeding Amble sample trips…");

  // Idempotency: drop previous samples (keeps users + their trips).
  await prisma.itineraryItem.deleteMany({ where: { day: { trip: { isSample: true } } } });
  await prisma.itineraryDay.deleteMany({ where: { trip: { isSample: true } } });
  await prisma.chatMessage.deleteMany({ where: { trip: { isSample: true } } });
  await prisma.expertRequest.deleteMany({ where: { trip: { isSample: true } } });
  await prisma.trip.deleteMany({ where: { isSample: true } });

  for (const cfg of SAMPLES) {
    const plan = generateMockPlan(cfg.inputs, { variant: cfg.variant });
    const destSentence = cfg.inputs.destinations.join(" + ");
    const trip = await prisma.trip.create({
      data: {
        title: cfg.title,
        summary: cfg.summary,
        isSample: true,
        status: "SAVED",
        currency: "USD",
        coverImage: COVER(cfg.imageSeed),
        destinationsRaw: toStrArray(cfg.inputs.destinations),
        interestsRaw: toStrArray(cfg.inputs.interests),
        travelers: cfg.inputs.travelers,
        budget: cfg.inputs.budget,
        pace: cfg.inputs.pace,
        days: {
          create: plan.days.map((d) => ({
            dayNumber: d.dayNumber,
            date: d.date ? new Date(`${d.date}T00:00:00`) : null,
            title: d.title,
            theme: d.theme,
            items: {
              create: d.items.map((it, idx) => ({
                timeOfDay: it.timeOfDay,
                order: idx,
                title: it.title,
                description: it.description,
                category: it.category,
                location: it.location,
                estimatedCost: it.estimatedCost,
              })),
            },
          })),
        },
      },
    });
    console.log(`  ✓ ${trip.title} (${destSentence}, ${plan.days.length} days)`);
  }

  const total = await prisma.trip.count();
  console.log(`Done — ${SAMPLES.length} sample trips created (${total} trips total).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
