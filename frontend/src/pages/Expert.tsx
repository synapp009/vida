import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, MapPin, Send, Sparkles } from "lucide-react";
import { api, type Expert as ExpertProfile } from "../lib/api";
import SectionHeading from "../components/SectionHeading";

function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Expert() {
  const [sp] = useSearchParams();
  const tripId = sp.get("trip") ?? undefined;
  const [experts, setExperts] = useState<ExpertProfile[]>([]);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ requestId: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.expertTeam().then(({ experts }) => setExperts(experts)).catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.expertRequest({ ...form, tripId });
      setDone({ requestId: res.requestId });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't submit the request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pb-24">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ink/5 bg-gradient-to-b from-ember-50/70 to-cream">
        <div className="shell py-16 text-center sm:py-20">
          <span className="chip bg-white text-ember-700 shadow-sm ring-1 ring-ember-200">
            <Sparkles className="h-3.5 w-3.5" /> Human experts, on demand
          </span>
          <h1 className="mx-auto mt-5 max-w-2xl font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            When AI gets you 90% there, let a human finish it
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-clay">
            Our planners live in the places you want to visit. Hand over your
            draft and a specialist will perfect it, book it and be on call while
            you travel.
          </p>
          <p className="mt-6 text-xs font-medium text-clay/70">
            Demo note: this flow is mocked — nothing is booked or charged.
          </p>
        </div>
      </section>

      <div className="shell grid gap-10 py-14 lg:grid-cols-[1.5fr_1fr]">
        {/* Request form */}
        <section>
          <SectionHeading
            eyebrow="Get matched"
            title="Request an expert"
            subtitle="Tell us the trip and what you need help with. We'll reply within 24 hours with a matching specialist."
          />

          {done ? (
            <div className="card mt-8 animate-pop-in p-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-ink">
                Request received!
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-clay">
                Thanks — a human expert will email you within 24 hours with
                thoughts on your trip. (Mock confirmation: no payment, nothing
                booked.)
              </p>
              <p className="mt-4 inline-block rounded-full bg-sand px-4 py-1.5 font-mono text-xs text-clay">
                Ref: {done.requestId}
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link to="/plan" className="btn-primary">
                  Plan another trip
                </Link>
                <button onClick={() => setDone(null)} className="btn-secondary">
                  Send another request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="card mt-8 space-y-4 p-6 sm:p-8">
              {tripId && (
                <p className="rounded-xl bg-ember-50 px-4 py-3 text-sm text-ember-800">
                  You're requesting help with the trip you're viewing — we'll
                  link your draft so the expert can pick it up instantly.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="expert-name" className="mb-1.5 block text-sm font-semibold text-ink">Your name</label>
                  <input
                    id="expert-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input"
                    placeholder="Jordan Smith"
                  />
                </div>
                <div>
                  <label htmlFor="expert-email" className="mb-1.5 block text-sm font-semibold text-ink">Email</label>
                  <input
                    id="expert-email"
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="expert-message" className="mb-1.5 block text-sm font-semibold text-ink">
                  What do you need help with?
                </label>
                <textarea
                  id="expert-message"
                  required
                  minLength={10}
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="input resize-none"
                  placeholder="e.g. We love the draft but need help picking the right neighbourhood, finding a hotel with a pool, and booking the trains…"
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                <Send className="h-4 w-4" />
                {busy ? "Sending…" : "Request my expert"}
              </button>
              <p className="text-center text-xs text-clay/70">
                Free to request · No obligation · Experts charge only if you book their help
              </p>
            </form>
          )}
        </section>

        {/* Experts grid */}
        <aside>
          <SectionHeading eyebrow="The team" title="Meet the experts" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-1">
            {experts.map((x) => (
              <div key={x.id} className="card flex gap-4 p-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-ember-400 to-ember-700 font-display text-lg font-bold text-white shadow-glow">
                  {initials(x.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-ink">{x.name}</h3>
                  <span className="chip mt-1 bg-ember-50 text-ember-700">{x.specialty}</span>
                  <p className="mt-2 text-[13px] leading-relaxed text-clay">{x.bio}</p>
                  <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-clay/70">
                    <MapPin className="h-3 w-3 text-ember-500" /> Based in {x.location}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-clay/60">
            Placeholder expert profiles for the demo.
          </p>
        </aside>
      </div>
    </div>
  );
}
