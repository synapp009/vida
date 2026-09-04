import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, X, UserRound } from "lucide-react";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";

const LINKS = [
  { to: "/plan", label: "Plan a trip" },
  { to: "/#samples", label: "Sample trips" },
  { to: "/expert", label: "Experts" },
];

export default function Navbar() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink/5 bg-cream/85 backdrop-blur-lg">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) =>
            l.to.startsWith("/#") ? (
              <a
                key={l.label}
                href={l.to}
                className="rounded-full px-4 py-2 text-sm font-medium text-clay transition hover:bg-white hover:text-ink"
              >
                {l.label}
              </a>
            ) : (
              <NavLink
                key={l.label}
                to={l.to}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-medium transition hover:bg-white hover:text-ink ${
                    isActive ? "bg-white text-ink shadow-sm" : "text-clay"
                  }`
                }
              >
                {l.label}
              </NavLink>
            )
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="btn-secondary"
                aria-label="Dashboard"
              >
                <UserRound className="h-4 w-4" />
                <span className="max-w-[10rem] truncate">{user.name || user.email}</span>
              </Link>
              <button onClick={handleSignOut} className="btn-ghost">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/auth" className="btn-ghost">
                Sign in
              </Link>
              <Link to="/plan" className="btn-primary">
                Start planning
              </Link>
            </>
          )}
        </div>

        <button
          className="btn-ghost p-2 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ink/5 bg-cream px-4 pb-5 pt-2 md:hidden">
          <nav className="flex flex-col">
            {LINKS.map((l) => (
              <a
                key={l.label}
                href={l.to}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium text-ink hover:bg-white"
              >
                {l.label}
              </a>
            ))}
            <Link
              to="/plan"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-3 text-base font-medium text-ink hover:bg-white"
            >
              Start planning
            </Link>
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-3 text-base font-medium text-ink hover:bg-white"
                >
                  My trips
                </Link>
                <button onClick={handleSignOut} className="rounded-xl px-3 py-3 text-left text-base font-medium text-clay hover:bg-white">
                  Sign out
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium text-ink hover:bg-white"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
