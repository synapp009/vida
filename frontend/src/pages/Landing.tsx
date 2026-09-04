import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Send,
  Sparkles,
  Star,
} from "lucide-react";
import { api, Trip } from "../lib/api";
import {
  CONTINENTS,
  DESTINATIONS,
  FAQS,
  FALLBACK_SAMPLES,
  HERO_SUGGESTIONS,
  STEPS,
  TESTIMONIALS,
} from "../lib/content";
import SectionHeading from "../components/SectionHeading";
import SampleTripCard from "../components/SampleTripCard";
import Faq from "../components/Faq";
import { picsum, TripImage } from "../components/TripImage";

function FallbackTripCard({ t }: { t: (typeof FALLBACK_SAMPLES)[number] }) {
  const trip = {
    id: "sample",
    title: t.title,
    summary: t.blurb,
    destinations: t.destinations,
    dayCount: t.days,
    travelers: null,
    coverImage: picsum(t.seed, 900, 560),
  } as unknown as Trip;
  return (
    <SampleTripCard
      trip={trip}
      to={`/plan?q=${encodeURIComponent(t.destinations[0])}`}
    />
  );
}

function SampleGridFallback() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {FALLBACK_SAMPLES.map((t) => (
        <FallbackTripCard key={t.seed} t={t} />
      ))}
    </div>
  );
}

function SkeletonCards() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <div className="skeleton aspect-[16/10]" />
          <div className="space-y-3 p-5">
            <div className="skeleton h-5 w-3/4" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [continent, setContinent] = useState<string>("All");
  const [destQuery, setDestQuery] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .samples()
      .then(({ trips }) => alive && setTrips(trips))
      .catch(() => alive && setTrips([])); // triggers fallback grid
    return () => {
      alive = false;
    };
  }, []);

  const goPlan = (q?: string) => {
    const qs = q || draft.trim();
    navigate(qs ? `/plan?q=${encodeURIComponent(qs)}` : "/plan");
  };

  const destinations = useMemo(() => {
    let list = DESTINATIONS;
    if (continent !== "All") list = list.filter((d) => d.continent === continent);
    if (destQuery.trim()) {
      const q = destQuery.trim().toLowerCase();
      list = list.filter(
        (d) => d.name.toLowerCase().includes(q) || d.continent.toLowerCase().includes(q)
      );
    }
    return list;
  }, [continent, destQuery]);

  return (
    <div className="overflow-x-clip">
      {/* ── HERO ─────────────────────────────────────────────── */}
      <section className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[38rem] bg-[radial-gradient(60%_60%_at_50%_-10%,#fae5da_0%,rgba(250,229,218,0)_70%)]"
        />
        <div className="shell pt-14 pb-16 sm:pt-20 sm:pb-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="chip bg-white text-ember-700 shadow-sm ring-1 ring-ember-200">
              <Sparkles className="h-3.5 w-3.5" />
              New — AI day-by-day itineraries with human experts on tap
            </span>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
              Plan a trip the way you'd tell a friend about it.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-clay">
              Tell {`Amble`} where you want to go and how you like to travel. In a
              minute you'll have a day-by-day itinerary you can refine — or hand
              to a real human expert.
            </p>

            {/* Chat-style input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                goPlan();
              }}
              className="mx-auto mt-8 max-w-xl"
            >
              <div className="flex items-center gap-2 rounded-full border border-ink/10 bg-white p-2 pl-5 shadow-lift focus-within:border-ember-500 focus-within:ring-4 focus-within:ring-ember-500/15">
                <MapPin className="h-5 w-5 shrink-0 text-ember-500" />
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Where do you want to go?"
                  className="w-full bg-transparent text-ink outline-none placeholder:text-clay/60"
                  aria-label="Where do you want to go?"
                />
                <button
                  type="submit"
                  className="btn-primary shrink-0 rounded-full px-4 py-2 sm:px-5"
                >
                  <Send className="h-4 w-4 sm:hidden" />
                  <span className="hidden sm:inline">Plan my trip</span>
                </button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-clay/70">Try:</span>
              {HERO_SUGGESTIONS.slice(0, 4).map((s) => (
                <button
                  key={s}
                  onClick={() => goPlan(s)}
                  className="rounded-full border border-ink/10 bg-white/70 px-3 py-1.5 text-xs font-medium text-clay transition hover:border-ember-400 hover:text-ember-700"
                >
                  {s}
                </button>
              ))}
            </div>

            <p className="mt-6 text-xs text-clay/70">
              Free to plan · No card needed · Works with or without dates
            </p>
          </div>
        </div>
      </section>

      {/* ── SAMPLE TRIPS ─────────────────────────────────────── */}
      <section id="samples" className="shell scroll-mt-20 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            eyebrow="Sample itineraries"
            title="Made-up trips, real-feeling plans"
            subtitle="A few example itineraries to show what the planner produces. Tap one to explore — these are sample content."
          />
          <Link to="/plan" className="btn-secondary">
            Build my own <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10">
          {trips === null ? (
            <SkeletonCards />
          ) : trips.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {trips.map((t) => (
                <SampleTripCard key={t.id} trip={t} />
              ))}
            </div>
          ) : (
            <SampleGridFallback />
          )}
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────── */}
      <section id="how" className="shell scroll-mt-20 py-14">
        <SectionHeading
          center
          eyebrow="How it works"
          title="From “somewhere warm” to a real plan in three steps"
          subtitle="No spreadsheets, no 40-tab research spiral. Just describe the trip and let the planner do the legwork."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.n} className="card relative p-7">
              <span className="absolute right-6 top-5 font-display text-5xl font-semibold text-ember-100">
                {s.n}
              </span>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ember-50 text-2xl">
                {s.emoji}
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-ink">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-clay">{s.body}</p>
              {i < 2 && (
                <ArrowUpRight
                  className="absolute -right-2 top-1/2 hidden h-6 w-6 text-dune md:block"
                  aria-hidden
                />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── TESTIMONIALS ─────────────────────────────────────── */}
      <section className="shell py-14">
        <SectionHeading
          eyebrow="Loved by planners"
          title="Early travellers, honest words"
          subtitle="Sample feedback from our early test group — real sentiments, placeholder names."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="card flex flex-col p-6">
              <div className="flex gap-0.5 text-ember-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-ink/85">
                “{t.quote}”
              </blockquote>
              <figcaption className="mt-5 border-t border-ink/5 pt-4">
                <p className="text-sm font-bold text-ink">{t.name}</p>
                <p className="text-xs text-clay">{t.trip}</p>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-clay/60">
          Sample testimonial content shown for illustration.
        </p>
      </section>

      {/* ── DESTINATIONS ─────────────────────────────────────── */}
      <section id="destinations" className="shell scroll-mt-20 py-14">
        <SectionHeading
          eyebrow="Find your next place"
          title="Browse by region"
          subtitle="Start anywhere — pick a country and we'll shape the plan around how you like to travel."
        />
        <div className="mt-8 flex flex-wrap items-center gap-2">
          {["All", ...CONTINENTS].map((c) => (
            <button
              key={c}
              onClick={() => setContinent(c)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                continent === c
                  ? "bg-ink text-cream"
                  : "bg-white text-clay ring-1 ring-ink/10 hover:text-ink"
              }`}
            >
              {c}
            </button>
          ))}
          <div className="ml-auto hidden sm:block">
            <input
              value={destQuery}
              onChange={(e) => setDestQuery(e.target.value)}
              placeholder="Search destinations…"
              className="input w-56 py-2"
              aria-label="Search destinations"
            />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {destinations.map((d) => (
            <Link
              key={d.name}
              to={`/plan?q=${encodeURIComponent(d.name)}`}
              className="group relative overflow-hidden rounded-3xl shadow-card transition hover:-translate-y-1 hover:shadow-lift"
            >
              <TripImage
                src={picsum(d.seed, 700, 900)}
                alt={d.name}
                className="aspect-[4/5]"
                imgClassName="transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <span className="text-[11px] font-bold uppercase tracking-widest text-cream/70">
                  {d.continent}
                </span>
                <h3 className="font-display text-lg font-semibold text-white">{d.name}</h3>
                <p className="mt-0.5 text-xs text-cream/80 opacity-0 transition group-hover:opacity-100">
                  {d.blurb}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section id="faq" className="shell scroll-mt-20 py-14">
        <SectionHeading
          center
          eyebrow="Questions, answered"
          title="Frequently asked questions"
        />
        <div className="mt-10">
          <Faq items={FAQS} />
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="shell py-14">
        <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-ember-500 via-ember-600 to-ember-800 px-6 py-14 text-center shadow-glow sm:px-12">
          <div
            aria-hidden
            className="absolute -left-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-20 -right-8 h-64 w-64 rounded-full bg-white/10 blur-3xl"
          />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Your next great trip is one chat away
            </h2>
            <p className="mt-4 text-ember-50">
              Describe it, watch the plan build, then fine-tune every day until
              it feels exactly right.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/plan"
                className="btn bg-white px-7 text-ember-700 hover:bg-cream"
              >
                Start planning — it's free
              </Link>
              <Link
                to="/expert"
                className="btn border border-white/40 text-white hover:bg-white/10"
              >
                Talk to a human expert
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
