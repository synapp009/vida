import { Link } from "react-router-dom";
import Logo from "./Logo";

const COLUMNS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: "Company",
    links: [
      { label: "About", to: "/about" },
      { label: "Blog", to: "/blog" },
      { label: "Contact", to: "/contact" },
      { label: "Careers", to: "/about" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "Plan a trip", to: "/plan" },
      { label: "Sample trips", to: "/#samples" },
      { label: "Talk to an expert", to: "/expert" },
      { label: "FAQ", to: "/#faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-ink/10 bg-[#2b241f] text-cream/80">
      <div className="shell grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="[&_span]:text-cream">
            <Logo light />
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream/70">
            The AI trip planner that turns a rough idea into a day-by-day
            itinerary you'll actually love — with humans in the loop when it
            counts.
          </p>
          <p className="mt-6 text-xs text-cream/40">
            Amble is an original concept demo. Names, quotes & photos shown are
            sample content.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="text-sm font-bold uppercase tracking-wider text-cream">
              {col.title}
            </h4>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    className="text-sm text-cream/70 transition hover:text-white"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-cream/10">
        <div className="shell flex flex-col items-center justify-between gap-2 py-6 text-xs text-cream/50 sm:flex-row">
          <span>© {new Date().getFullYear()} Amble Travel Co. — made for wanderers.</span>
          <span>Built with warmth ☕ · React · Express · Prisma</span>
        </div>
      </div>
    </footer>
  );
}
