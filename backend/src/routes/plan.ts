import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, HttpError, isSseRequest, startSse, sendSse, endSse } from "../lib/http";
import { generateItinerary, replaceItinerary, GenerationError } from "../services/planner";
import { serializeTripFull, loadTripFull } from "../services/serialize";
import { toStrArray, parseStrArray } from "../lib/util";
import type { PlanDraft, PlanInputs, ChatMsg } from "../lib/types";

const router = Router();

const dayInput = z
  .number()
  .int()
  .min(1)
  .max(45)
  .nullable()
  .optional();

const planRequestSchema = z.object({
  inputs: z.object({
    destinations: z.array(z.string().trim().min(1).max(80)).min(1).max(6),
    tripLengthDays: dayInput,
    startDate: z.string().max(20).nullable().optional(),
    travelers: z.number().int().min(1).max(50).nullable().optional(),
    budget: z.string().max(120).nullable().optional(),
    pace: z.string().max(40).nullable().optional(),
    occasion: z.string().max(80).nullable().optional(),
    interests: z.array(z.string().min(1).max(40)).max(12).default([]).optional(),
  }),
  conversation: z
    .array(
      z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })
    )
    .max(80)
    .optional(),
});

function toPlanInputs(b: z.infer<typeof planRequestSchema>["inputs"]): PlanInputs {
  return {
    destinations: b.destinations.map((d) => d.trim()).filter(Boolean),
    tripLengthDays: b.tripLengthDays ?? null,
    startDate: b.startDate || null,
    travelers: b.travelers ?? null,
    budget: b.budget || null,
    pace: b.pace || null,
    occasion: b.occasion || null,
    interests: b.interests ?? [],
  };
}

/** Derive endDate from a startDate + number of nights (day count). */
function endDateFrom(startIso: string | null, dayCount: number): Date | null {
  if (!startIso) return null;
  const d = new Date(`${startIso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + Math.max(0, dayCount - 1));
  return d;
}

/**
 * POST /api/plan
 * Collects trip inputs (+ optional wizard conversation), streams "building"
 * stages, then persists + returns the full itinerary.
 */
router.post("/plan", asyncHandler(async (req, res) => {
  const parsed = planRequestSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    throw new HttpError(400, "We need at least one destination and a few details to plan with.");
  }
  const { inputs: rawInputs, conversation = [] } = parsed.data;
  const inputs = toPlanInputs(rawInputs);
  const stream = isSseRequest(req);
  if (stream) startSse(res);

  const emit = (type: string, payload: Record<string, unknown>) => {
    if (stream) sendSse(res, { type, ...payload });
  };

  try {
    // Persist the planning conversation under a new trip shell.
    const trip = await prisma.trip.create({
      data: {
        title: `${inputs.destinations[0] || "Trip"} — planning`,
        summary: null,
        destinationsRaw: toStrArray(inputs.destinations),
        interestsRaw: toStrArray(inputs.interests),
        travelers: inputs.travelers,
        budget: inputs.budget,
        pace: inputs.pace,
        status: "PLANNING",
        currency: "USD",
        startDate: inputs.startDate ? new Date(`${inputs.startDate}T00:00:00`) : null,
        messages: {
          create: conversation.map((m: ChatMsg) => ({ role: m.role, content: m.content })),
        },
      },
    });

    const onStage = (message: string) => emit("stage", { message });
    const { plan, provider } = await generateItinerary(inputs, {
      history: conversation,
      onStage,
    });

    emit("stage", { message: "Polishing every day of your trip…" });
    await replaceItinerary(trip.id, plan);
    const dayCount = plan.days.length;

    const saved = await prisma.trip.update({
      where: { id: trip.id },
      data: {
        title: plan.title,
        summary: plan.summary || null,
        currency: plan.currency || "USD",
        status: "SAVED",
        endDate: endDateFrom(inputs.startDate, dayCount),
        messages: {
          create: {
            role: "assistant",
            content: `Here's your ${dayCount}-day plan${plan.summary ? `: ${plan.summary}` : ""}`,
          },
        },
      },
      include: {
        days: { orderBy: { dayNumber: "asc" }, include: { items: { orderBy: { order: "asc" } } } },
      },
    });

    const tripJson = serializeTripFull(saved as any);
    const mock = provider === "mock";
    emit("complete", { trip: tripJson, provider, mock });

    if (stream) {
      endSse(res);
    } else {
      res.json({ trip: tripJson, provider, mock });
    }
  } catch (e) {
    const message = e instanceof GenerationError ? e.message : "Something went wrong while planning your trip. Please try again.";
    emit("error", { error: message });
    if (stream) endSse(res);
    else res.status(502).json({ error: message });
  }
}));

/** Render a persisted trip back into the PlanDraft contract for LLM context. */
function planDraftFromTrip(trip: Awaited<ReturnType<typeof loadTripFull>>): PlanDraft | null {
  if (!trip) return null;
  return {
    title: trip.title,
    summary: trip.summary || "",
    currency: trip.currency || "USD",
    days: trip.days.map((d) => ({
      dayNumber: d.dayNumber,
      date: d.date ? d.date.toISOString().slice(0, 10) : null,
      title: d.title,
      theme: d.theme,
      items: d.items.map((it) => ({
        timeOfDay: it.timeOfDay as PlanDraft["days"][number]["items"][number]["timeOfDay"],
        title: it.title,
        description: it.description,
        category: it.category as PlanDraft["days"][number]["items"][number]["category"],
        location: it.location,
        estimatedCost: it.estimatedCost,
        lat: it.lat,
        lng: it.lng,
      })),
    })),
  };
}

/**
 * POST /api/refine
 * Takes an existing itinerary + a natural-language change request, streams the
 * "editing" progress and returns the updated full itinerary.
 */
router.post("/refine", asyncHandler(async (req, res) => {
  const parsed = z
    .object({
      tripId: z.string().min(1),
      instruction: z.string().min(2).max(1000),
      conversation: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(40).optional(),
    })
    .safeParse(req.body ?? {});
  if (!parsed.success) throw new HttpError(400, "A change request is required.");

  const { tripId, instruction } = parsed.data;
  const trip = await loadTripFull(tripId);
  if (!trip) throw new HttpError(404, "Trip not found.");

  // Editing rules: samples are read-only; anonymous trips can be edited by anyone
  // visiting; otherwise the owner only.
  const canEdit = !trip.isSample && (!trip.userId || (req.user && trip.userId === req.user.id));
  if (!canEdit) {
    throw new HttpError(403, trip.isSample
      ? "This is an example plan. Start your own trip to edit it with AI."
      : "You can only edit trips that belong to your account.");
  }

  const stream = isSseRequest(req);
  if (stream) startSse(res);
  const emit = (type: string, payload: Record<string, unknown>) => {
    if (stream) sendSse(res, { type, ...payload });
  };

  try {
    const history: ChatMsg[] = (parsed.data.conversation ?? []).map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const previousPlan = planDraftFromTrip(trip);

    const inputs: PlanInputs = {
      destinations: parseStrArray(trip.destinationsRaw),
      tripLengthDays: trip.days.length || null,
      startDate: trip.startDate ? trip.startDate.toISOString().slice(0, 10) : null,
      travelers: trip.travelers,
      budget: trip.budget,
      pace: trip.pace,
      occasion: null,
      interests: parseStrArray(trip.interestsRaw),
    };

    const onStage = (message: string) => emit("stage", { message });
    const { plan, provider } = await generateItinerary(inputs, {
      history,
      instruction,
      previousPlan,
      onStage,
    });

    await prisma.chatMessage.create({
      data: { tripId, role: "user", content: instruction },
    });
    await replaceItinerary(tripId, plan);
    const dayCount = plan.days.length;

    const updated = await prisma.trip.update({
      where: { id: tripId },
      data: {
        title: plan.title,
        summary: plan.summary || trip.summary,
        currency: plan.currency || trip.currency || "USD",
        status: "SAVED",
        endDate: endDateFrom(trip.startDate ? trip.startDate.toISOString().slice(0, 10) : null, dayCount),
        messages: {
          create: {
            role: "assistant",
            content: `Done — I updated the plan${plan.summary ? `: ${plan.summary}` : ""}`,
          },
        },
      },
      include: {
        days: { orderBy: { dayNumber: "asc" }, include: { items: { orderBy: { order: "asc" } } } },
      },
    });

    const tripJson = serializeTripFull(updated as any);
    const mock = provider === "mock";
    emit("complete", { trip: tripJson, provider, mock });

    if (stream) endSse(res);
    else res.json({ trip: tripJson, provider, mock });
  } catch (e) {
    const message = e instanceof GenerationError ? e.message : "Couldn't update the trip — please try again.";
    emit("error", { error: message });
    if (stream) endSse(res);
    else res.status(502).json({ error: message });
  }
}));

export default router;
