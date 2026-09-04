export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#d95a31" />
      <path
        d="M24 8c-7 6-11 11-11 17a11 11 0 0 0 22 0c0-6-4-11-11-17Z"
        fill="none"
        stroke="#fbf7f1"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="25.5" r="3.6" fill="#fbf7f1" />
      <path d="M14 33c-2.5 1-3.5 2.6-3 5" fill="none" stroke="#fbf7f1" strokeWidth="3" strokeLinecap="round" />
      <path d="M34 33c2.5 1 3.5 2.6 3 5" fill="none" stroke="#fbf7f1" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({
  to = "/",
  light = false,
}: {
  to?: string;
  light?: boolean;
}) {
  return (
    <a href={to} className="flex items-center gap-2.5">
      <LogoMark className="h-8 w-8" />
      <span
        className={`font-display text-2xl font-semibold tracking-tight ${
          light ? "text-white" : "text-ink"
        }`}
      >
        Amble
      </span>
    </a>
  );
}
