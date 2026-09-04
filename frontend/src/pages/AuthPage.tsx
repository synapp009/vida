import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const next = sp.get("next") || "/dashboard";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [google, setGoogle] = useState<{ configured: boolean } | null>(null);

  useEffect(() => {
    api.providers().then((p) => setGoogle(p.google)).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, navigate, next]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(mode, email, password, name || undefined);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const googleUrl = google?.configured ? "/api/auth/google" : null;

  return (
    <div className="shell flex min-h-[80vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="text-center">
          <span className="chip bg-ember-50 text-ember-700 ring-1 ring-ember-200">
            {mode === "login" ? <LogIn className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
            {mode === "login" ? "Welcome back" : "Join Amble"}
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold text-ink">
            {mode === "login" ? "Sign in to your trips" : "Create your account"}
          </h1>
          <p className="mt-2 text-sm text-clay">
            {mode === "login"
              ? "Your saved itineraries are waiting."
              : "Save trips, sync across devices and go deeper with experts."}
          </p>
        </div>

        <div className="card mt-8 p-6 sm:p-8">
          {googleUrl ? (
            <>
              <a href={googleUrl} className="btn-secondary w-full">
                <GoogleIcon /> Continue with Google
              </a>
              <div className="my-5 flex items-center gap-3 text-xs text-clay/60">
                <span className="h-px flex-1 bg-ink/10" /> or with email <span className="h-px flex-1 bg-ink/10" />
              </div>
            </>
          ) : (
            <p className="mb-5 rounded-xl bg-sand/70 px-4 py-2.5 text-center text-xs text-clay">
              Google sign-in isn't configured on this deployment — email works
              fine. Add <code className="rounded bg-white px-1">GOOGLE_CLIENT_ID</code> to enable it.
            </p>
          )}

          <form onSubmit={submit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-sm font-semibold text-ink">Name</label>
                <input
                  id="auth-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input"
                  placeholder="Your name"
                  autoComplete="name"
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-semibold text-ink">Email</label>
              <input
                id="auth-email"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-sm font-semibold text-ink">Password</label>
              <input
                id="auth-password"
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder={mode === "register" ? "At least 6 characters" : "Your password"}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
              />
            </div>

            {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

            <button type="submit" disabled={busy} className="btn-primary w-full py-3">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-sm text-clay">
          {mode === "login" ? (
            <>
              New to Amble?{" "}
              <button onClick={() => setMode("register")} className="font-semibold text-ember-600 hover:underline">
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button onClick={() => setMode("login")} className="font-semibold text-ember-600 hover:underline">
                Sign in
              </button>
            </>
          )}
        </p>
        <p className="mt-3 text-center text-xs text-clay/60">
          Planning works without an account — this just saves your trips.{" "}
          <Link to="/plan" className="text-ember-600 hover:underline">
            Plan first
          </Link>
        </p>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52Z" />
    </svg>
  );
}
