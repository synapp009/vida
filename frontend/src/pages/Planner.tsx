import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { api, PlanInputs } from "../lib/api";
import {
  BUDGET_BANDS,
  DURATION_PRESETS,
  INTERESTS,
  OCCASIONS,
  PACE_OPTIONS,
} from "../lib/content";

interface Answers {
  destinations: string[];
  days: number | null;
  startDate: string | null;
  travelers: number | null;
  budget: string | null;
  interests: string[];
  pace: string | null;
  occasion: string | null;
}

const DEFAULT_ANSWERS: Answers = {
  destinations: [],
  days: null,
  startDate: null,
  travelers: null,
  budget: null,
  interests: [],
  pace: null,
  occasion: null,
};

type StepId = "destinations" | "duration" | "travelers" | "budget" | "interests" | "pace" | "occasion";

const STEPS: StepId[] = [
  "destinations",
  "duration",
  "travelers",
  "budget",
  "interests",
  "pace",
  "occasion",
];

const QUESTIONS: Record<StepId, string> = {
  destinations: "Where do you want to go?",
  duration: "About how long are you thinking?",
  travelers: "Who's coming along?",
  budget: "What's the daily budget per person?",
  interests: "What kind of traveller are you? Pick a few.",
  pace: "How packed do you like your days?",
  occasion: "Any special occasion we should design for?",
};

function answerText(step: StepId, a: Answers): string {
  switch (step) {
    case "destinations":
      return a.destinations.join(", ");
    case "duration":
      return a.days ? `About ${a.days} days` : "";
    case "travelers":
      return a.travelers ? `${a.travelers} ${a.travelers === 1 ? "traveler" : "travelers"}` : "";
    case "budget":
      return a.budget ?? "";
    case "interests":
      return a.interests.length
        ? INTERESTS.filter((i) => a.interests.includes(i.value))
            .map((i) => i.label)
            .join(", ")
        : "";
    case "pace":
      return a.pace ?? "";
    case "occasion":
      return a.occasion && a.occasion !== "none" ? a.occasion : "No special occasion";
  }
}

/** Parse the hero box's free-text query into prefill values. */
function parseHeroQuery(q: string): { destinations: string[]; days: number | null } {
  const daysMatch = q.match(/(\d{1,2})\s*(?:days?|nights?)/i);
  const days = daysMatch ? Math.min(45, Math.max(1, Number(daysMatch[1]))) : null;
  let cleaned = q.replace(/(\d{1,2})\s*(?:days?|nights?)/gi, "").trim();
  cleaned = cleaned
    .replace(/\b(?:for|in|about|roughly|around)\b/gi, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  const destinations = cleaned
    .split(/\s*[,&+]\s*|\s+and\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
  return { destinations, days };
}

const QUICK_DESTS = ["Lisbon", "Kyoto", "Bali", "Banff", "Paris", "Tokyo", "Mexico City", "Reykjavík"];

export default function Planner() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const heroQ = params.get("q") || "";

  const prefill = useMemo(() => parseHeroQuery(heroQ), [heroQ]);
  const [answers, setAnswers] = useState<Answers>(() => {
    const a = { ...DEFAULT_ANSWERS, destinations: prefill.destinations };
    if (prefill.days) a.days = prefill.days;
    return a;
  });

  const initialIdx = prefill.destinations.length && prefill.days ? 2 : prefill.destinations.length ? 1 : 0;
  const [idx, setIdx] = useState<number>(initialIdx);

  const [destDraft, setDestDraft] = useState("");
  const [customDays, setCustomDays] = useState("");
  const [building, setBuilding] = useState(false);
  const [stages, setStages] = useState<string[]>([]);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const step = STEPS[Math.min(idx, STEPS.length - 1)];
  const isReview = idx >= STEPS.length;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [idx, answers, building]);

  const setA = (patch: Partial<Answers>) => setAnswers((a) => ({ ...a, ...patch }));

  const next = () => setIdx((i) => Math.min(STEPS.length, i + 1));
  const back = () => {
    if (building) return;
    setIdx((i) => Math.max(0, i - 1));
  };

  // Each step's control can advance the wizard.
  const canContinue = (): boolean => {
    switch (step) {
      case "destinations":
        return answers.destinations.length > 0;
      case "duration":
        return !!answers.days;
      case "travelers":
        return !!answers.travelers;
      case "budget":
        return !!answers.budget;
      case "interests":
        return answers.interests.length > 0;
      case "pace":
        return !!answers.pace;
      case "occasion":
        return true;
    }
  };

  const conversation = useMemo(() => {
    const msgs: { role: "user" | "assistant"; content: string }[] = [];
    for (const s of STEPS) {
      const q = QUESTIONS[s];
      const an = answerText(s, answers);
      if (!an) continue;
      msgs.push({ role: "assistant", content: q });
      msgs.push({ role: "user", content: an });
    }
    return msgs;
  }, [answers]);

  const build = async () => {
    setBuilding(true);
    setBuildError(null);
    setStages([]);
    setIsMock(false);
    const inputs: PlanInputs = {
      destinations: answers.destinations,
      tripLengthDays: answers.days,
      startDate: answers.startDate,
      travelers: answers.travelers,
      budget: answers.budget,
      interests: answers.interests,
      pace: answers.pace,
      occasion: answers.occasion && answers.occasion !== "none" ? answers.occasion : null,
    };
    try {
      const trip = await api.plan(
        { inputs, conversation },
        {
          onStage: (m) => setStages((s) => [...s, m]),
          onMock: (m) => setIsMock(m),
        }
      );
      navigate(`/trip/${trip.id}`);
    } catch (e) {
      setBuildError(e instanceof Error ? e.message : "Something went wrong.");
      setBuilding(false);
    }
  };

  const progress = (Math.min(idx, STEPS.length) / STEPS.length) * 100;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 text-center">
        <span className="chip bg-ember-50 text-ember-700 ring-1 ring-ember-200">
          <Sparkles className="h-3.5 w-3.5" /> Trip planner
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink sm:text-4xl">
          Tell us about your trip
        </h1>
        <p className="mt-2 text-clay">
          Answer a few questions — or keep it loose. We'll fill in the blanks.
        </p>
      </div>

      {/* Progress */}
      <div className="mb-8">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-dune/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-ember-400 to-ember-600 transition-all duration-500"
            style={{ width: `${building ? 100 : progress}%` }}
          />
        </div>
      </div>

      {/* ── BUILDING SCREEN ─────────────────────────────── */}
      {building ? (
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ember-500 text-white shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Building your {answers.days}-day trip
              </h2>
              <p className="text-sm text-clay">
                {answers.destinations.join(" & ")} · {answers.travelers}{" "}
                {answers.travelers === 1 ? "traveler" : "travelers"}
              </p>
            </div>
          </div>

          <div className="mt-7 space-y-3">
            {stages.map((s, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-2xl bg-sand/70 px-4 py-3 text-sm text-ink animate-fade-up"
                style={{ animationDelay: `${i * 0}ms` }}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="h-4 w-4" />
                </span>
                {s}
              </div>
            ))}
            <div className="flex items-center gap-3 rounded-2xl bg-ember-50 px-4 py-3 text-sm font-medium text-ember-800">
              <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
              <span className="flex items-center gap-1">
                {stages.length ? "Still going…" : "Thinking about your trip"}
                <span className="inline-flex gap-0.5 pl-1">
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      className="h-1.5 w-1.5 animate-dot-blink rounded-full bg-ember-600"
                      style={{ animationDelay: `${d * 0.2}s` }}
                    />
                  ))}
                </span>
              </span>
            </div>
          </div>

          {isMock && (
            <p className="mt-6 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Demo mode:</strong> no AI key is configured, so this is a
                sample-quality plan from the built-in planner. Add{" "}
                <code className="rounded bg-white px-1">OPENAI_API_KEY</code> to
                .env for fully live AI plans.
              </span>
            </p>
          )}
        </div>
      ) : (
        /* ── CHAT ─────────────────────────────────────── */
        <div className="card overflow-hidden">
          <div className="flex h-[26rem] flex-col overflow-y-auto px-4 py-5 sm:h-[28rem] sm:px-6">
            {/* Intro bubble */}
            <Bubble role="assistant">
              <p>
                Hi, I'm <strong>Amble</strong> ✨ — tell me about the trip and
                I'll build your itinerary. Let's start simple.
              </p>
            </Bubble>

            {/* Answered history */}
            {STEPS.slice(0, Math.max(0, Math.min(idx, STEPS.length))).map((s) => (
              <div key={s}>
                <Bubble role="assistant">{QUESTIONS[s]}</Bubble>
                <Bubble role="user">
                  {s === "destinations" ? (
                    <span className="inline-flex flex-wrap gap-1.5">
                      {answers.destinations.map((d) => (
                        <span
                          key={d}
                          className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-sm font-semibold"
                        >
                          <MapPin className="h-3.5 w-3.5 text-ember-600" />
                          {d}
                        </span>
                      ))}
                    </span>
                  ) : (
                    answerText(s, answers)
                  )}
                </Bubble>
              </div>
            ))}

            {/* Current question */}
            {!isReview && (
              <Bubble role="assistant" typing>
                {QUESTIONS[step]}
              </Bubble>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Controls */}
          <div className="border-t border-ink/5 bg-cream/60 px-4 py-4 sm:px-6">
            {isReview ? (
              <div className="animate-fade-up">
                <p className="mb-3 text-center text-sm font-semibold text-ink">
                  Ready when you are 👇
                </p>
                {buildError && (
                  <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-center text-sm text-red-700">
                    {buildError}
                  </p>
                )}
                <button onClick={build} className="btn-primary w-full py-3 text-base">
                  <Sparkles className="h-4 w-4" /> Build my trip
                </button>
                <button onClick={back} className="btn-ghost mx-auto mt-2 block text-sm">
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
              </div>
            ) : (
              <div className="animate-fade-up">
                {step === "destinations" && (
                  <DestControls
                    draft={destDraft}
                    setDraft={setDestDraft}
                    list={answers.destinations}
                    add={(d) => setA({ destinations: [...answers.destinations, d] })}
                    remove={(d) =>
                      setA({ destinations: answers.destinations.filter((x) => x !== d) })
                    }
                  />
                )}
                {step === "duration" && (
                  <DurationControls
                    days={answers.days}
                    setDays={(n) => setA({ days: n })}
                    custom={customDays}
                    setCustom={setCustomDays}
                    startDate={answers.startDate}
                    setStartDate={(d) => setA({ startDate: d })}
                  />
                )}
                {step === "travelers" && (
                  <ChipRow
                    options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: n === 1 ? "Just me" : `${n} travellers` }))}
                    value={answers.travelers ? String(answers.travelers) : null}
                    onPick={(v) => setA({ travelers: Number(v) })}
                  />
                )}
                {step === "budget" && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {BUDGET_BANDS.map((b) => (
                      <button
                        key={b.value}
                        onClick={() => setA({ budget: b.label })}
                        className={`rounded-2xl border px-4 py-3 text-left transition ${
                          answers.budget === b.label
                            ? "border-ember-500 bg-ember-50 ring-2 ring-ember-500/30"
                            : "border-ink/10 bg-white hover:border-ember-300"
                        }`}
                      >
                        <p className="text-sm font-bold text-ink">{b.label}</p>
                        <p className="mt-0.5 text-xs text-clay">{b.desc}</p>
                      </button>
                    ))}
                  </div>
                )}
                {step === "interests" && (
                  <div className="flex flex-wrap gap-2">
                    {INTERESTS.map((i) => {
                      const active = answers.interests.includes(i.value);
                      return (
                        <button
                          key={i.value}
                          onClick={() =>
                            setA({
                              interests: active
                                ? answers.interests.filter((x) => x !== i.value)
                                : [...answers.interests, i.value],
                            })
                          }
                          className={`rounded-full border px-3.5 py-2 text-sm font-medium transition ${
                            active
                              ? "border-ember-500 bg-ember-500 text-white"
                              : "border-ink/15 bg-white text-ink hover:border-ember-400"
                          }`}
                        >
                          <span className="mr-1.5">{i.emoji}</span>
                          {i.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {step === "pace" && (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {PACE_OPTIONS.map((p) => (
                      <button
                        key={p.value}
                        onClick={() => setA({ pace: p.value })}
                        className={`rounded-2xl border px-4 py-3 text-left transition ${
                          answers.pace === p.value
                            ? "border-ember-500 bg-ember-50 ring-2 ring-ember-500/30"
                            : "border-ink/10 bg-white hover:border-ember-300"
                        }`}
                      >
                        <p className="text-sm font-bold text-ink">
                          {p.emoji} {p.label}
                        </p>
                        <p className="mt-0.5 text-xs text-clay">{p.desc}</p>
                      </button>
                    ))}
                  </div>
                )}
                {step === "occasion" && (
                  <div className="flex flex-wrap gap-2">
                    {OCCASIONS.map((o) => (
                      <button
                        key={o.value || "none"}
                        onClick={() => setA({ occasion: o.value || "none" })}
                        className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                          (answers.occasion || "none") === (o.value || "none")
                            ? "border-ember-500 bg-ember-500 text-white"
                            : "border-ink/15 bg-white text-ink hover:border-ember-400"
                        }`}
                      >
                        {o.emoji} {o.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-3">
                  <button onClick={back} className="btn-ghost px-3 text-sm">
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <button
                    onClick={next}
                    disabled={!canContinue()}
                    className="btn-primary px-6"
                  >
                    {step === "occasion" ? "Review trip" : "Continue"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* little building blocks */}
    </div>
  );
}

/* ---------- little building blocks ---------- */

function Bubble({
  role,
  typing,
  children,
}: {
  role: "assistant" | "user";
  typing?: boolean;
  children: React.ReactNode;
}) {
  const assistant = role === "assistant";
  return (
    <div className={`mb-3 flex ${assistant ? "justify-start" : "justify-end"}`}>
      {assistant && (
        <div className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ember-500 text-xs text-white">
          ✨
        </div>
      )}
      <div
        className={`max-w-[80%] rounded-3xl px-4 py-2.5 text-sm leading-relaxed animate-fade-in ${
          assistant
            ? "rounded-tl-md bg-sand/80 text-ink"
            : "rounded-tr-md bg-ember-500 text-white"
        }`}
      >
        {typing ? (
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 animate-dot-blink rounded-full bg-clay" />
            <span className="h-1.5 w-1.5 animate-dot-blink rounded-full bg-clay" style={{ animationDelay: "0.2s" }} />
            <span className="h-1.5 w-1.5 animate-dot-blink rounded-full bg-clay" style={{ animationDelay: "0.4s" }} />
          </span>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function DestControls({
  draft,
  setDraft,
  list,
  add,
  remove,
}: {
  draft: string;
  setDraft: (s: string) => void;
  list: string[];
  add: (d: string) => void;
  remove: (d: string) => void;
}) {
  const submit = () => {
    const v = draft.trim().replace(/[.?!]+$/, "");
    if (!v) return;
    if (!list.some((d) => d.toLowerCase() === v.toLowerCase())) add(v);
    setDraft("");
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {QUICK_DESTS.filter((d) => !list.some((x) => x.toLowerCase() === d.toLowerCase())).map((d) => (
          <button
            key={d}
            onClick={() => add(d)}
            className="rounded-full border border-ink/10 bg-white px-3 py-1.5 text-xs font-medium text-clay transition hover:border-ember-400 hover:text-ember-700"
          >
            <Plus className="mr-1 inline h-3 w-3" /> {d}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a destination and press enter"
          className="input"
          aria-label="Add destination"
        />
        <button type="submit" className="btn-secondary shrink-0 px-4" aria-label="Add">
          <Plus className="h-4 w-4" />
        </button>
      </form>
      {list.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {list.map((d) => (
            <span
              key={d}
              className="inline-flex items-center gap-1.5 rounded-full bg-ember-100 px-3 py-1.5 text-sm font-semibold text-ember-800"
            >
              <MapPin className="h-3.5 w-3.5" /> {d}
              <button onClick={() => remove(d)} className="text-ember-700 hover:text-ember-900" aria-label={`Remove ${d}`}>
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function DurationControls({
  days,
  setDays,
  custom,
  setCustom,
  startDate,
  setStartDate,
}: {
  days: number | null;
  setDays: (n: number) => void;
  custom: string;
  setCustom: (s: string) => void;
  startDate: string | null;
  setStartDate: (d: string | null) => void;
}) {
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {DURATION_PRESETS.map((n) => (
          <button
            key={n}
            onClick={() => setDays(n)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              days === n
                ? "bg-ember-500 text-white"
                : "border border-ink/15 bg-white text-ink hover:border-ember-400"
            }`}
          >
            {n} days
          </button>
        ))}
        <input
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value);
            const n = Number(e.target.value);
            if (Number.isInteger(n) && n > 0) setDays(Math.min(45, n));
          }}
          type="number"
          min={1}
          max={45}
          placeholder="Other…"
          className="input w-28 py-2 text-center"
          aria-label="Custom number of days"
        />
      </div>
      <label className="mt-4 flex items-center gap-2 text-xs font-medium text-clay">
        <input
          type="checkbox"
          checked={!!startDate}
          onChange={(e) => setStartDate(e.target.checked ? "" : null)}
          className="h-4 w-4 rounded accent-ember-500"
        />
        I know my start date
      </label>
      {startDate !== null && (
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="input mt-2 w-full sm:w-56"
          aria-label="Start date"
        />
      )}
    </div>
  );
}

function ChipRow({
  options,
  value,
  onPick,
}: {
  options: { value: string; label: string }[];
  value: string | null;
  onPick: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onPick(o.value)}
          className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
            value === o.value
              ? "bg-ember-500 text-white"
              : "border border-ink/15 bg-white text-ink hover:border-ember-400"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
