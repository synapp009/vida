import { MapPin } from "lucide-react";

/**
 * Placeholder "map" — a stylized preview so the page reads like a real product
 * without needing a tiles/API key. Swap in Leaflet/Mapbox behind the same
 * component when a key is available (see README).
 */
export default function MiniMap({
  count,
  label = "Map preview",
  interactive = false,
}: {
  count: number;
  label?: string;
  interactive?: boolean;
}) {
  const pins = Math.max(1, Math.min(count, 8));
  const positions = Array.from({ length: pins }, (_, i) => ({
    x: 16 + (i * 37 + ((i * 13) % 11)) % 68,
    y: 18 + ((i * 29 + ((i * 7) % 13)) % 58),
  }));

  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink/10 bg-gradient-to-br from-emerald-50 via-teal-50 to-sky-50">
      {/* faint graticule */}
      <svg viewBox="0 0 100 80" className="absolute inset-0 h-full w-full opacity-60">
        <g stroke="#9ad1c2" strokeWidth="0.35" fill="none">
          {[16, 33, 50, 66].map((x) => (
            <line key={`v${x}`} x1={x} y1="0" x2={x} y2="80" strokeDasharray="1.5 2" />
          ))}
          {[20, 40, 60].map((y) => (
            <line key={`h${y}`} x1="0" y1={y} x2="100" y2={y} strokeDasharray="1.5 2" />
          ))}
        </g>
        {/* winding route */}
        <path
          d="M 14 60 C 24 46, 30 66, 40 52 S 54 40, 62 54 S 80 46, 88 32"
          fill="none"
          stroke="#d95a31"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.55"
        />
      </svg>
      {positions.map((p, i) => (
        <span
          key={i}
          className="absolute -translate-x-1/2 -translate-y-full"
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember-500 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full border border-white bg-ember-600 shadow" />
          </span>
        </span>
      ))}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-white/70 px-3 py-1.5 text-[11px] font-medium text-clay backdrop-blur">
        <MapPin className="h-3 w-3 text-ember-600" />
        {label} {interactive ? "— interactive when a map key is added" : "(placeholder)"}
      </div>
    </div>
  );
}
