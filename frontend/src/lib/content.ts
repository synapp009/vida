/** Static copy + sample data used across pages. All quotes/bios are sample content. */

export const BRAND = "Amble";
export const TAGLINE = "Travel, planned — the easy way.";

// --- Planning options -------------------------------------------------------

export interface BudgetBand {
  value: string;
  label: string;
  desc: string;
}

export const BUDGET_BANDS: BudgetBand[] = [
  { value: "cozy", label: "Cozy ($100–$175/day)", desc: "Hostels, street food, free sights" },
  { value: "comfortable", label: "Comfortable ($175–$275/day)", desc: "Nice hotels, great meals, a splurge or two" },
  { value: "premium", label: "Premium ($275–$450/day)", desc: "Boutique stays & memorable dining" },
  { value: "luxe", label: "Luxe ($450+/day)", desc: "Design hotels, private guides, tasting menus" },
];

export const PACE_OPTIONS = [
  { value: "Relaxed", emoji: "🐢", label: "Relaxed", desc: "One or two things a day, room to wander" },
  { value: "Balanced", emoji: "🚶", label: "Balanced", desc: "A good mix of seeing and savoring" },
  { value: "Fast-paced", emoji: "⚡", label: "Fast-paced", desc: "Packed days, maximize the highlights" },
];

export interface Interest {
  value: string;
  emoji: string;
  label: string;
  desc: string;
}

export const INTERESTS: Interest[] = [
  { value: "culture", emoji: "🏛️", label: "Culture & history", desc: "Museums, old towns, heritage" },
  { value: "food", emoji: "🍜", label: "Food & drink", desc: "Markets, tastings, great tables" },
  { value: "adventure", emoji: "🧗", label: "Adventure", desc: "Hikes, bikes, adrenaline" },
  { value: "nature", emoji: "🌲", label: "Nature & outdoors", desc: "Trails, parks, big landscapes" },
  { value: "relaxation", emoji: "🧘", label: "Relaxation", desc: "Slow days, spas, beaches" },
  { value: "shopping", emoji: "🛍️", label: "Shopping", desc: "Markets, boutiques, finds" },
  { value: "nightlife", emoji: "🌃", label: "Nightlife", desc: "Bars, music, after-dark energy" },
  { value: "family", emoji: "🧸", label: "Family-friendly", desc: "Low-stress wins for all ages" },
  { value: "romance", emoji: "🌹", label: "Romance", desc: "Candlelit, unhurried, for two" },
];

export const OCCASIONS = [
  { value: "", label: "No special occasion", emoji: "🙂" },
  { value: "Solo trip", label: "Solo", emoji: "🎒" },
  { value: "Couples trip", label: "Couples", emoji: "💞" },
  { value: "Family trip", label: "Family", emoji: "👨‍👩‍👧‍👦" },
  { value: "Friends trip", label: "Friends", emoji: "🥂" },
  { value: "Honeymoon", label: "Honeymoon", emoji: "💍" },
  { value: "Birthday trip", label: "Birthday", emoji: "🎂" },
  { value: "Workation", label: "Workation", emoji: "💻" },
];

export const DURATION_PRESETS = [3, 4, 5, 6, 7, 8, 10, 14];

// --- Landing content --------------------------------------------------------

export const STEPS = [
  {
    n: "01",
    title: "Tell us about your trip",
    body: "Drop in a destination — where, when, who's coming, budget and travel style. You can type it like you'd tell a friend.",
    emoji: "🗺️",
  },
  {
    n: "02",
    title: "AI builds your day-by-day plan",
    body: "Our planner turns it into a real itinerary — morning, afternoon and evening ideas with sensible pacing, estimates and booking links to research.",
    emoji: "✨",
  },
  {
    n: "03",
    title: "Refine it — or hand it to an expert",
    body: "Ask the AI to swap a day, dial up relaxation or find a cheaper hotel. For big trips, a human expert can take it over and finish the job.",
    emoji: "🤝",
  },
];

export interface Testimonial {
  quote: string;
  name: string;
  trip: string;
}

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "I typed 'two weeks in Japan, no idea where to start' and got back a day-by-day plan that actually made sense. We used almost all of it.",
    name: "Priya N.",
    trip: "Japan · 14 days",
  },
  {
    quote:
      "The 'make it more relaxed' button is magic. It rewrote our whole Sicily week to leave us time to just sit in piazzas.",
    name: "Sam & Jules",
    trip: "Sicily · 7 days",
  },
  {
    quote:
      "Travelling with three kids under ten, I expected chaos. Amble planned around naps and playgrounds better than I could.",
    name: "Danielle R.",
    trip: "Costa Rica · 8 days",
  },
  {
    quote:
      "We got a human expert for our honeymoon and she found a cliffside hotel our AI plan kept missing. Best of both worlds.",
    name: "Tomás G.",
    trip: "Greece · 10 days",
  },
];

export interface Faq {
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  {
    q: "How does Amble actually plan my trip?",
    a: "You describe where you want to go and how you like to travel (in a chat box or a short form). Our AI builds a day-by-day draft — flights, stays, meals and activities with pacing that matches your style. Every number is an estimate to refine, not a hard booking.",
  },
  {
    q: "Is it free to use?",
    a: "Planning is free — build as many trips as you like and keep them in your dashboard. Some optional extras (live expert help, PDF export bundles, priority plans) may be paid later. Nothing is charged unless you book something or hire an expert.",
  },
  {
    q: "Can Amble book flights and hotels for me?",
    a: "Not yet, and it never books anything without you. Amble points you to the right search and suggests properties with realistic prices. A human expert can handle the actual booking end-to-end if you want the concierge treatment.",
  },
  {
    q: "What are the 'human experts'?",
    a: "Real people who've lived in or travelled the region dozens of times. You can request one from any itinerary. They review your plan, fix what AI gets wrong, and can arrange bookings. In this demo the request flow is mocked — no real charge or booking happens.",
  },
  {
    q: "How is this different from a generic chatbot?",
    a: "Generic chat AIs give you lists of suggestions. Amble structures the output into a real itinerary — organized by day and time of day — with cost estimates, pacing that matches your trip style, and a running chat to refine it after you see the draft.",
  },
  {
    q: "Does Amble work for family, group or solo trips?",
    a: "Yes. Tell us who's travelling and we tune pacing and choices — kid-friendly stops and nap buffers, nightlife for friends, quiet corners for solo travellers, and room for everyone to enjoy in groups.",
  },
  {
    q: "What if I only know the vibe, not the dates?",
    a: "That's fine — dates are optional. You can give a trip length (or none) and we'll suggest a sensible number of days for the places you pick. You can lock in exact dates whenever you're ready.",
  },
  {
    q: "How accurate are the prices?",
    a: "They're planning estimates derived from typical seasonal costs — useful for choosing between budget bands and comparing trips, but real prices move. Always confirm on the booking site, or let an expert source exact quotes.",
  },
  {
    q: "Where does my data go?",
    a: "Your trips are stored in your account and used only to build your plans. We never sell your data. AI providers process the text you send for planning purposes. You can delete any trip at any time.",
  },
  {
    q: "Can I share my itinerary?",
    a: "Yes — every trip gets a shareable link and a PDF export, so you can send the plan to travel partners, your family, or your own phone for the road.",
  },
];

export interface Destination {
  name: string;
  continent: string;
  blurb: string;
  seed: string;
}

export const DESTINATIONS: Destination[] = [
  { name: "Portugal", continent: "Europe", blurb: "Sun-soaked coasts, hillside cities & pastéis", seed: "amble-portugal" },
  { name: "Italy", continent: "Europe", blurb: "La dolce vita, art cities & slow food", seed: "amble-italy" },
  { name: "France", continent: "Europe", blurb: "Markets, wine roads & golden-hour cafés", seed: "amble-france" },
  { name: "Japan", continent: "Asia", blurb: "Temples, neon, trains & remarkable food", seed: "amble-japan" },
  { name: "Thailand", continent: "Asia", blurb: "Islands, street food & jungle temples", seed: "amble-thailand" },
  { name: "Vietnam", continent: "Asia", blurb: "Halong, Hoi An & pho on every corner", seed: "amble-vietnam" },
  { name: "Morocco", continent: "Africa", blurb: "Souks, Sahara nights & mint tea", seed: "amble-morocco" },
  { name: "Kenya", continent: "Africa", blurb: "Safari plains & Swahili coasts", seed: "amble-kenya" },
  { name: "Canada", continent: "Americas", blurb: "Rockies, lakes & big-sky national parks", seed: "amble-canada" },
  { name: "Mexico", continent: "Americas", blurb: "Colonial towns, cenotes & beach breaks", seed: "amble-mexico" },
  { name: "Costa Rica", continent: "Americas", blurb: "Rainforest, sloths & pura vida", seed: "amble-costa-rica" },
  { name: "Colombia", continent: "Americas", blurb: "Cartagena color, coffee & salsa", seed: "amble-colombia" },
  { name: "Greece", continent: "Europe", blurb: "Aegean islands & ancient lanes", seed: "amble-greece" },
  { name: "New Zealand", continent: "Oceania", blurb: "Fiords, hobbits & endless adventure", seed: "amble-nz" },
  { name: "Australia", continent: "Oceania", blurb: "Coastal drives & outback sunsets", seed: "amble-australia" },
  { name: "Spain", continent: "Europe", blurb: "Tapas, fiestas & Gaudí dreams", seed: "amble-spain" },
];

export const CONTINENTS = ["Europe", "Asia", "Africa", "Americas", "Oceania"];

export const HERO_SUGGESTIONS = [
  "Kyoto & Osaka, 7 days",
  "A week in Lisbon",
  "Two weeks across Italy",
  "Costa Rica with kids",
  "Safari in Kenya",
  "Beach honeymoon in Greece",
];

/** Shown only if the sample-trips API is unreachable. */
export const FALLBACK_SAMPLES = [
  { title: "Lisbon in 5 Days: Hills, Pastéis & Fado", destinations: ["Lisbon"], days: 5, blurb: "Sunset miradouros, tram rides & fado nights.", seed: "amble-lisbon" },
  { title: "Kyoto & Osaka in 7 Days", destinations: ["Kyoto", "Osaka"], days: 7, blurb: "Temples, tea houses & legendary street food.", seed: "amble-kyoto" },
  { title: "Banff & Lake Louise in 6 Days", destinations: ["Banff", "Lake Louise"], days: 6, blurb: "Turquoise lakes, ridge hikes & hot springs.", seed: "amble-banff" },
  { title: "Paris for Two in 4 Days", destinations: ["Paris"], days: 4, blurb: "Romance, art & long lunches by the Seine.", seed: "amble-paris" },
  { title: "Tokyo with Tweens in 5 Days", destinations: ["Tokyo"], days: 5, blurb: "Arcades, ramen crawls & robot energy.", seed: "amble-tokyo" },
  { title: "Tuscany Slow Road Trip in 7 Days", destinations: ["Florence", "Siena"], days: 7, blurb: "Hill towns, wine roads & farmhouse lunches.", seed: "amble-tuscany" },
];
