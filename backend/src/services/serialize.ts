import { prisma } from "../db";
import { parseStrArray } from "../lib/util";
import type { ItineraryDay, ItineraryItem, Trip } from "@prisma/client";

/**
 * API serializers. Dates are converted to ISO strings; JSON-array columns are
 * parsed. Totals are computed with "per traveler" semantics (see README).
 */

type TripWithDays = Trip & {
  days: (ItineraryDay & { items: ItineraryItem[] })[];
};

export function itemTotalCostPerPerson(
  days: { items: { estimatedCost: number | null }[] }[]
): number {
  return days.reduce(
    (sum, d) =>
      sum +
      d.items.reduce(
        (s, it) => s + (it.estimatedCost && it.estimatedCost > 0 ? it.estimatedCost : 0),
        0
      ),
    0
  );
}

export function serializeTripMeta(
  trip: Trip,
  extra?: { dayCount?: number; days?: TripWithDays["days"] }
) {
  const days = extra?.days;
  const perPerson = days ? itemTotalCostPerPerson(days) : null;
  return {
    id: trip.id,
    userId: trip.userId,
    title: trip.title,
    summary: trip.summary,
    destinations: parseStrArray(trip.destinationsRaw),
    interests: parseStrArray(trip.interestsRaw),
    startDate: trip.startDate ? trip.startDate.toISOString() : null,
    endDate: trip.endDate ? trip.endDate.toISOString() : null,
    travelers: trip.travelers,
    budget: trip.budget,
    pace: trip.pace,
    status: trip.status,
    currency: trip.currency || "USD",
    isSample: trip.isSample,
    coverImage: trip.coverImage,
    createdAt: trip.createdAt.toISOString(),
    updatedAt: trip.updatedAt.toISOString(),
    dayCount: extra?.dayCount ?? days?.length ?? null,
    totalCostPerPerson: perPerson === null ? null : Math.round(perPerson),
  };
}

export function serializeTripFull(trip: TripWithDays) {
  const meta = serializeTripMeta(trip, { dayCount: trip.days.length, days: trip.days });
  return {
    ...meta,
    days: trip.days.map((d) => ({
      id: d.id,
      dayNumber: d.dayNumber,
      date: d.date ? d.date.toISOString().slice(0, 10) : null,
      title: d.title,
      theme: d.theme,
      totalCost: Math.round(
        d.items.reduce(
          (s, it) => s + (it.estimatedCost && it.estimatedCost > 0 ? it.estimatedCost : 0),
          0
        )
      ),
      items: d.items.map((it) => ({
        id: it.id,
        timeOfDay: it.timeOfDay,
        order: it.order,
        title: it.title,
        description: it.description,
        category: it.category,
        location: it.location,
        estimatedCost: it.estimatedCost,
        lat: it.lat,
        lng: it.lng,
      })),
    })),
  };
}

export async function loadTripFull(id: string): Promise<TripWithDays | null> {
  return prisma.trip.findUnique({
    where: { id },
    include: {
      days: {
        orderBy: { dayNumber: "asc" },
        include: { items: { orderBy: { order: "asc" } } },
      },
    },
  });
}
