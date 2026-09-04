import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Copy,
  Download,
  Edit3,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Save,
  Share2,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  Wand2,
} from "lucide-react";
import { api, ItineraryDay, Trip } from "../lib/api";
import { categoryMeta } from "../lib/categories";
import { formatMoney, formatDateLong, timeOfDayLabel } from "../lib/format";
import { TripImage, tripImageUrl } from "../components/TripImage";
import MiniMap from "../components/MiniMap";
import { exportTripPdf } from "../lib/pdf";
import { useAuth } from "../context/AuthContext";

export default function Itinerary() {
  const { id } = useParams<{ id: string }>();
  const [sp] = useSearchParams();
  const token = sp.get("token") ?? undefined;
  const { user, refresh } = useAuth();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    setLoading(true);
    api
      .getTrip(id, token)
      .then(({ trip }) => alive && setTrip(trip))
      .catch((e) => alive && setError(e.message || "Trip not found."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id, token]);

  const notify = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const share = async () => {
    if (!trip) return;
    try {
      const { shareToken } = await api.shareTrip(trip.id);
      if (!shareToken) {
        notify("This example trip can't be shared — start your own!");
        return;
      }
      const url = `${window.location.origin}/trip/${trip.id}?token=${shareToken}`;
      await navigator.clipboard.writeText(url);
      notify("Shareable link copied to clipboard ✨");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Couldn't create a share link.");
    }
  };

  const saveToAccount = async () => {
    if (!trip || !user) return;
    setRefreshing(true);
    try {
      await api.claimTrip(trip.id);
      await refresh();
      notify("Saved to your account 🎉");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Couldn't save the trip.");
    } finally {
      setRefreshing(false);
    }
  };

  const totalForTravelers = useMemo(() => {
    if (!trip) return 0;
    const per = trip.totalCostPerPerson ?? 0;
    return per * (trip.travelers && trip.travelers > 1 ? trip.travelers : 1);
  }, [trip]);

  if (loading) return <ItinerarySkeleton />;

  if (error || !trip) {
    return (
      <div className="shell flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ember-50 text-ember-600">
          <MapPin className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-semibold text-ink">
          We couldn't find that trip
        </h1>
        <p className="mt-2 max-w-sm text-clay">{error}</p>
        <div className="mt-6 flex gap-3">
          <Link to="/plan" className="btn-primary">
            Plan a new trip
          </Link>
          <Link to="/" className="btn-secondary">
            Back home
          </Link>
        </div>
      </div>
    );
  }

  const editable = !trip.isSample;

  return (
    <div className="pb-24">
      {/* ── Cover banner ─────────────────────────────── */}
      <div className="shell pt-6">
        <div className="relative overflow-hidden rounded-4xl shadow-lift">
          <TripImage
            src={tripImageUrl(trip.coverImage, trip.destinations, 1600, 640)}
            alt={trip.title}
            className="h-56 sm:h-72 lg:h-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-ink/10" />

          {/* actions */}
          <div className="absolute right-4 top-4 flex gap-2">
            {trip.isSample ? (
              <span className="chip bg-white/90 text-ink shadow backdrop-blur">Example plan</span>
            ) : (
              <>
                <button onClick={share} className="btn bg-white/90 px-3 py-2 text-xs shadow backdrop-blur hover:bg-white">
                  <Share2 className="h-3.5 w-3.5" /> Share
                </button>
                <button onClick={() => exportTripPdf(trip)} className="btn bg-white/90 px-3 py-2 text-xs shadow backdrop-blur hover:bg-white">
                  <Download className="h-3.5 w-3.5" /> PDF
                </button>
              </>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
            <div className="flex flex-wrap gap-1.5 pb-2">
              {trip.destinations.map((d) => (
                <span key={d} className="chip bg-white/90 text-ink backdrop-blur">
                  <MapPin className="h-3 w-3 text-ember-600" /> {d}
                </span>
              ))}
              {!trip.isSample && trip.userId === null && (
                <span className="chip bg-amber-400/90 text-ink backdrop-blur">
                  <Lock className="h-3 w-3" /> Private draft
                </span>
              )}
            </div>
            <h1 className="max-w-3xl font-display text-2xl font-semibold leading-tight text-white sm:text-4xl">
              {trip.title}
            </h1>
            {trip.summary && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
                {trip.summary}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-white/70" /> {trip.dayCount ?? "—"} days
              </span>
              {trip.startDate && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-white/70" />
                  {formatDateLong(trip.startDate)}
                  {trip.endDate ? ` – ${formatDateLong(trip.endDate)}` : ""}
                </span>
              )}
              {trip.travelers && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-white/70" /> {trip.travelers}{" "}
                  {trip.travelers === 1 ? "traveler" : "travelers"}
                </span>
              )}
              {trip.budget && (
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="h-4 w-4 text-white/70" /> {trip.budget}
                </span>
              )}
              {trip.pace && <span className="inline-flex items-center gap-1.5">⚡ {trip.pace}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* ── Body ─────────────────────────────────────── */}
      <div className="shell mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* main column */}
        <div className="min-w-0">
          {/* save banner for anonymous trips */}
          {!trip.isSample && user && trip.userId === null && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ember-200 bg-ember-50 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-medium text-ember-900">
                <Save className="h-4 w-4" /> Save this trip to your dashboard so you don't lose it.
              </p>
              <button onClick={saveToAccount} disabled={refreshing} className="btn-primary px-4 py-2 text-xs">
                {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save to account
              </button>
            </div>
          )}

          <DayTimeline trip={trip} days={trip.days} />

          {editable ? (
            <AiEditDock
              trip={trip}
              onUpdated={(t) => {
                setTrip(t);
                notify("Itinerary updated ✨");
              }}
              onMock={(m) => m && notify("Demo mode — edits are sample-quality (add an AI key for live ones).")}
            />
          ) : (
            <div className="card mt-8 flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ember-50 text-ember-600">
                  <Wand2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-ink">Love this example?</p>
                  <p className="text-sm text-clay">
                    Start your own plan and Amble will build a custom version around you.
                  </p>
                </div>
              </div>
              <Link
                to={`/plan?q=${encodeURIComponent(trip.destinations[0] || "")}`}
                className="btn-primary shrink-0"
              >
                Make it mine <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>

        {/* sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Wallet className="h-5 w-5 text-ember-500" /> Trip budget
            </h3>
            <div className="mt-4 space-y-3">
              <CostRow label="Activities & stays (per person)" value={formatMoney(trip.totalCostPerPerson, trip.currency)} />
              {trip.travelers && trip.travelers > 1 && (
                <CostRow
                  label={`Total for ${trip.travelers} travellers`}
                  value={formatMoney(totalForTravelers, trip.currency)}
                  strong
                />
              )}
            </div>
            <p className="mt-4 rounded-xl bg-sand/70 px-3 py-2 text-[11px] leading-relaxed text-clay">
              Planning estimates only — real prices move. All amounts are per
              traveler unless noted.
            </p>
          </div>

          <div>
            <MiniMap count={trip.dayCount ?? trip.days.length} />
          </div>

          {/* expert CTA */}
          <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-cream">
            <div aria-hidden className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-ember-500/30 blur-2xl" />
            <p className="eyebrow text-ember-300">Prefer a human?</p>
            <h3 className="mt-1 font-display text-xl font-semibold text-white">
              Hand it to a real expert
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-cream/70">
              An Amble specialist can review this draft, fix the gaps AI can't
              see, and arrange bookings for you.
            </p>
            <Link
              to={`/expert?trip=${trip.id}`}
              className="btn mt-4 w-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <UserRound className="h-4 w-4" /> Talk to an expert
            </Link>
          </div>

          {/* meta footer */}
          {!trip.isSample && (
            <div className="flex gap-2">
              <button onClick={() => exportTripPdf(trip)} className="btn-secondary flex-1 text-xs">
                <FileText className="h-4 w-4" /> Download PDF
              </button>
              <button onClick={share} className="btn-secondary flex-1 text-xs">
                <Copy className="h-4 w-4" /> Share link
              </button>
            </div>
          )}
        </aside>
      </div>

      {toast && (
        <div className="fixed inset-x-0 bottom-6 z-50 mx-auto w-fit animate-pop-in rounded-full bg-ink px-5 py-2.5 text-sm text-cream shadow-lift">
          {toast}
        </div>
      )}
    </div>
  );
}

/* ── Day timeline ───────────────────────────────────────────── */

function CostRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-ink/5 pb-3 last:border-0 last:pb-0">
      <span className={`text-sm ${strong ? "font-semibold text-ink" : "text-clay"}`}>{label}</span>
      <span className={`font-semibold ${strong ? "text-ember-700" : "text-ink"}`}>{value}</span>
    </div>
  );
}

function DayTimeline({ trip, days }: { trip: Trip; days: ItineraryDay[] }) {
  return (
    <div>
      <h2 className="mb-4 font-display text-xl font-semibold text-ink">
        Day-by-day plan
      </h2>
      <ol className="relative space-y-4 before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-px before:bg-dune">
        {days.map((day, i) => (
          <DayCard key={day.id} day={day} trip={trip} defaultOpen={i === 0} />
        ))}
      </ol>
    </div>
  );
}

function DayCard({
  day,
  trip,
  defaultOpen,
}: {
  day: ItineraryDay;
  trip: Trip;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const currency = trip.currency || "USD";

  return (
    <li className="relative pl-12">
      <span className="absolute left-0 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-ember-500 font-display text-sm font-bold text-white shadow-glow ring-4 ring-cream">
        {day.dayNumber}
      </span>
      <div className={`card overflow-hidden transition ${open ? "shadow-lift" : ""}`}>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
          aria-expanded={open}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="font-display text-base font-semibold text-ink sm:text-lg">
                {day.title || `Day ${day.dayNumber}`}
              </h3>
              {day.date && (
                <span className="text-xs font-medium text-clay">{formatDateLong(day.date)}</span>
              )}
            </div>
            {day.theme && (
              <span className="mt-1 inline-flex items-center gap-1 text-xs text-ember-700">
                <Sparkles className="h-3 w-3" /> {day.theme}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-xs font-semibold text-clay sm:inline">
              ~{formatMoney(day.totalCost, currency)}
            </span>
            <ChevronDown
              className={`h-5 w-5 text-clay transition-transform duration-300 ${open ? "rotate-180" : ""}`}
            />
          </div>
        </button>

        <div
          className={`grid transition-all duration-300 ${
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="border-t border-ink/5 px-2 py-3 sm:px-5 sm:py-4">
              {day.items.length === 0 ? (
                <p className="px-3 py-2 text-sm text-clay">A free day to wander ✨</p>
              ) : (
                <ul>
                  {day.items.map((item, i) => {
                    const prev = day.items[i - 1];
                    const label = prev && prev.timeOfDay === item.timeOfDay ? null : timeOfDayLabel(item.timeOfDay);
                    const meta = categoryMeta(item.category);
                    const Icon = meta.icon;
                    return (
                      <li key={item.id} className="print-break-avoid px-1">
                        {label && (
                          <div className="mb-2 mt-1 flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-clay">
                              {label}
                            </span>
                            <span className="h-px flex-1 bg-dune/60" />
                          </div>
                        )}
                        <div className="group flex gap-3 rounded-2xl p-2.5 transition hover:bg-cream">
                          <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.chip}`}>
                            <Icon className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-sm font-semibold text-ink">{item.title}</p>
                              <span className="shrink-0 text-xs font-bold text-ink/80">
                                {item.estimatedCost && item.estimatedCost > 0
                                  ? formatMoney(item.estimatedCost, currency)
                                  : "free"}
                              </span>
                            </div>
                            {item.description && (
                              <p className="mt-0.5 text-[13px] leading-relaxed text-clay">
                                {item.description}
                              </p>
                            )}
                            {item.location && (
                              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-clay/80">
                                <MapPin className="h-3 w-3 text-ember-500" /> {item.location}
                              </p>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/* ── Edit-with-AI dock ──────────────────────────────────────── */

const QUICK_EDITS = [
  "Make it more relaxed",
  "Swap day 2",
  "Find cheaper stays",
  "More local food spots",
];

function AiEditDock({
  trip,
  onUpdated,
  onMock,
}: {
  trip: Trip;
  onUpdated: (t: Trip) => void;
  onMock: (mock: boolean) => void;
}) {
  const [history, setHistory] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const send = async (instruction: string) => {
    const msg = instruction.trim();
    if (!msg || busy) return;
    setBusy(true);
    setText("");
    setHistory((h) => [...h, { role: "user", content: msg }]);
    try {
      const next = await api.refine(
        { tripId: trip.id, instruction: msg, conversation: history },
        {
          onStage: (m) => setStage(m),
          onMock: (m) => onMock(m),
        }
      );
      setHistory((h) => [...h, { role: "assistant", content: stage || "Updated!" }]);
      onUpdated(next);
    } catch (e) {
      setHistory((h) => [
        ...h,
        { role: "assistant", content: e instanceof Error ? e.message : "Couldn't update." },
      ]);
    } finally {
      setBusy(false);
      setStage("");
    }
  };

  return (
    <div className="card mt-8 overflow-hidden">
      <div className="flex items-center gap-3 border-b border-ink/5 bg-gradient-to-r from-ember-50 to-cream px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ember-500 text-white shadow-glow">
          <Wand2 className="h-4.5 w-4.5" />
        </div>
        <div>
          <h3 className="font-display text-base font-semibold text-ink">Edit with AI</h3>
          <p className="text-xs text-clay">Type a change and watch the plan update below.</p>
        </div>
        <Edit3 className="ml-auto h-4 w-4 text-ember-400" />
      </div>

      {history.length > 0 && (
        <div className="max-h-64 space-y-2 overflow-y-auto px-5 py-4">
          {history.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <span
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed ${
                  m.role === "user"
                    ? "rounded-tr-md bg-ember-500 text-white"
                    : "rounded-tl-md bg-sand text-ink"
                }`}
              >
                {m.content}
              </span>
            </div>
          ))}
        </div>
      )}

      {busy && (
        <div className="flex items-center gap-2 px-5 pb-2 text-xs font-medium text-ember-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          {stage || "Editing your itinerary…"}
        </div>
      )}

      <div className="px-5 pb-4">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_EDITS.map((q) => (
            <button
              key={q}
              disabled={busy}
              onClick={() => send(q)}
              className="rounded-full border border-ember-200 bg-white px-2.5 py-1 text-[11px] font-medium text-ember-700 transition hover:bg-ember-50 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
          className="flex gap-2"
        >
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={busy}
            placeholder='e.g. "swap day 3 for something more relaxed"'
            className="input flex-1"
            aria-label="Edit instruction"
          />
          <button type="submit" disabled={busy || !text.trim()} className="btn-primary shrink-0">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendIcon />}
          </button>
        </form>
      </div>
    </div>
  );
}

function SendIcon() {
  return <ArrowUpRight className="h-4 w-4" />;
}

/* ── Skeleton ───────────────────────────────────────────────── */

function ItinerarySkeleton() {
  return (
    <div className="shell pb-24 pt-6">
      <div className="skeleton h-56 rounded-4xl sm:h-72 lg:h-80" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="skeleton h-5 w-2/3" />
              <div className="skeleton mt-4 h-4 w-full" />
              <div className="skeleton mt-2 h-4 w-5/6" />
            </div>
          ))}
        </div>
        <div className="space-y-5">
          <div className="card p-6">
            <div className="skeleton h-5 w-1/2" />
            <div className="skeleton mt-4 h-4 w-full" />
          </div>
          <div className="skeleton h-56 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
