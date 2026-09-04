/** Formatting helpers shared across the UI. */

export function formatMoney(
  n: number | null | undefined,
  currency = "USD"
): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `$${Math.round(n ?? 0)}`;
  }
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDateLong(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatDateFull(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function timeOfDayLabel(t: string): string {
  switch (t) {
    case "MORNING":
      return "Morning";
    case "AFTERNOON":
      return "Afternoon";
    case "EVENING":
      return "Evening";
    default:
      return "Flexible";
  }
}

export function plural(n: number | null | undefined, word: string): string {
  if (!n) return "";
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Person-friendly summary of travellers. */
export function travellersLabel(n: number | null | undefined): string {
  if (!n) return "";
  if (n === 1) return "1 traveler";
  return `${n} travelers`;
}
