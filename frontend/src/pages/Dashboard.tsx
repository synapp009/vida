import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Compass,
  Loader2,
  MapPin,
  Plus,
  Save,
  Trash2,
  UserRound,
} from "lucide-react";
import { api, Trip } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { TripImage, tripImageUrl } from "../components/TripImage";
import { formatMoney } from "../lib/format";

const STATUS_LABEL: Record<string, string> = {
  SAVED: "Planned",
  PLANNING: "Draft",
  EXPERT_REQUESTED: "With an expert",
};

function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "SAVED"
      ? "bg-emerald-50 text-emerald-700"
      : status === "EXPERT_REQUESTED"
      ? "bg-violet-50 text-violet-700"
      : "bg-amber-50 text-amber-700";
  return <span className={`chip ${tone}`}>{STATUS_LABEL[status] || status}</span>;
}

export default function Dashboard() {
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"trips" | "profile">("trips");
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Profile state
  const [name, setName] = useState("");
  const [savingName, setSavingName] = useState(false);

  const load = useCallback(async () => {
    try {
      const { trips } = await api.myTrips();
      setTrips(trips);
    } catch {
      setToast("Couldn't load your trips.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth?next=/dashboard", { replace: true });
      return;
    }
    if (user) {
      setName(user.name || "");
      load();
    }
  }, [authLoading, user, navigate, load]);

  const notify = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 3000);
  };

  const removeTrip = async (t: Trip) => {
    if (!window.confirm(`Delete “${t.title}”?`)) return;
    try {
      await api.deleteTrip(t.id);
      setTrips((list) => list.filter((x) => x.id !== t.id));
      notify("Trip deleted.");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Couldn't delete the trip.");
    }
  };

  const saveProfile = async () => {
    setSavingName(true);
    try {
      const { user: updated } = await api.updateProfile({ name });
      await api.me();
      setName(updated.name || "");
      notify("Profile updated.");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Couldn't update profile.");
    } finally {
      setSavingName(false);
    }
  };

  if (authLoading) {
    return (
      <div className="shell flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-ember-500" />
      </div>
    );
  }
  if (!user) return null;

  return (
    <div className="shell py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink sm:text-4xl">
            Hi, {user.name || "traveler"} 👋
          </h1>
        </div>
        <Link to="/plan" className="btn-primary">
          <Plus className="h-4 w-4" /> New trip
        </Link>
      </div>

      <div className="mt-8 flex gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-ink/5 w-fit">
        <button
          onClick={() => setTab("trips")}
          className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
            tab === "trips" ? "bg-ink text-cream" : "text-clay hover:text-ink"
          }`}
        >
          My trips ({trips.length})
        </button>
        <button
          onClick={() => setTab("profile")}
          className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
            tab === "profile" ? "bg-ink text-cream" : "text-clay hover:text-ink"
          }`}
        >
          Profile
        </button>
      </div>

      <div className="mt-8">
        {tab === "trips" && (
          <div>
            {loading ? (
              <div className="grid gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="card flex gap-4 p-4">
                    <div className="skeleton h-24 w-32 shrink-0 rounded-2xl" />
                    <div className="flex-1 space-y-3 py-1">
                      <div className="skeleton h-4 w-3/4" />
                      <div className="skeleton h-4 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : trips.length === 0 ? (
              <div className="card flex flex-col items-center px-6 py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-ember-50 text-ember-500">
                  <Compass className="h-8 w-8" />
                </div>
                <h2 className="mt-5 font-display text-2xl font-semibold text-ink">
                  No trips saved yet
                </h2>
                <p className="mt-2 max-w-sm text-clay">
                  When you plan a trip you'll find it here — ready to reopen,
                  edit with AI or share with travel buddies.
                </p>
                <Link to="/plan" className="btn-primary mt-6">
                  Plan your first trip
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {trips.map((t) => (
                  <div key={t.id} className="card group overflow-hidden">
                    <Link to={`/trip/${t.id}`} className="flex gap-4 p-4">
                      <TripImage
                        src={tripImageUrl(t.coverImage, t.destinations, 320, 240)}
                        alt=""
                        className="h-24 w-32 shrink-0 rounded-2xl"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="line-clamp-1 font-display text-base font-semibold text-ink group-hover:text-ember-700">
                            {t.title}
                          </h3>
                          <StatusBadge status={t.status} />
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs text-clay">
                          {t.destinations.join(", ") || "Somewhere lovely"}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-clay">
                          {t.dayCount ? (
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" /> {t.dayCount} days
                            </span>
                          ) : null}
                          {t.totalCostPerPerson ? (
                            <span className="inline-flex items-center gap-1">
                              <Save className="h-3 w-3" />
                              {formatMoney(t.totalCostPerPerson, t.currency)}/person
                            </span>
                          ) : null}
                          {t.travelers ? (
                            <span className="inline-flex items-center gap-1">
                              <UserRound className="h-3 w-3" /> {t.travelers}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                    <div className="flex items-center justify-between border-t border-ink/5 px-4 py-2">
                      <span className="inline-flex items-center gap-1 text-[11px] text-clay/70">
                        <MapPin className="h-3 w-3 text-ember-500" />
                        Updated{" "}
                        {new Date(t.updatedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <button
                        onClick={() => removeTrip(t)}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-clay transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "profile" && user && (
          <div className="grid gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
            <div className="card flex flex-col items-center p-8 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-ember-400 to-ember-700 font-display text-2xl font-bold text-white shadow-glow">
                {(user.name || user.email || "A").slice(0, 1).toUpperCase()}
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">
                {user.name || "No name yet"}
              </h2>
              <p className="text-sm text-clay">{user.email}</p>
              <span className="chip mt-3 bg-sand text-clay">
                Signed in with {user.authProvider === "google" ? "Google" : "email"}
              </span>
              <button
                onClick={async () => {
                  await signOut();
                  navigate("/");
                }}
                className="btn-secondary mt-6 w-full"
              >
                Sign out
              </button>
            </div>

            <div className="card p-6 sm:p-8">
              <h3 className="font-display text-lg font-semibold text-ink">
                Profile settings
              </h3>
              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="profile-name" className="mb-1.5 block text-sm font-semibold text-ink">Display name</label>
                  <input
                    id="profile-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input"
                    placeholder="How should we greet you?"
                  />
                </div>
                <div>
                  <label htmlFor="profile-email" className="mb-1.5 block text-sm font-semibold text-ink">Email</label>
                  <input id="profile-email" value={user.email} disabled className="input bg-sand/60 text-clay" />
                  <p className="mt-1.5 text-xs text-clay/70">
                    Email can't be changed here yet — password reset is coming soon.
                  </p>
                </div>
                <button onClick={saveProfile} disabled={savingName} className="btn-primary">
                  {savingName ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save changes
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed inset-x-0 bottom-6 z-50 mx-auto w-fit animate-pop-in rounded-full bg-ink px-5 py-2.5 text-sm text-cream shadow-lift">
          {toast}
        </div>
      )}
    </div>
  );
}
