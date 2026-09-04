import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Users } from "lucide-react";
import type { Trip } from "../lib/api";
import { TripImage, tripImageUrl } from "./TripImage";

export default function SampleTripCard({
  trip,
  to,
}: {
  trip: Trip;
  /** Override the destination link (used by offline fallbacks). */
  to?: string;
}) {
  const days = trip.dayCount ?? 0;
  return (
    <Link
      to={to ?? `/trip/${trip.id}`}
      className="group card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative">
        <TripImage
          src={tripImageUrl(trip.coverImage, trip.destinations, 900, 560)}
          alt={trip.title}
          className="aspect-[16/10] transition duration-500 group-hover:scale-[1.03]"
          imgClassName="transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {trip.destinations.slice(0, 2).map((d) => (
            <span
              key={d}
              className="rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink shadow-sm backdrop-blur"
            >
              {d}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-semibold leading-snug text-ink">
          {trip.title}
        </h3>
        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-clay">
          {trip.summary}
        </p>

        <div className="mt-4 flex items-center gap-4 text-xs font-medium text-clay">
          {days > 0 && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" /> {days} days
            </span>
          )}
          {trip.travelers ? (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {trip.travelers}
            </span>
          ) : null}
        </div>

        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ember-600 transition group-hover:gap-2.5">
          View itinerary <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
