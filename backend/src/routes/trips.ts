import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, HttpError } from "../lib/http";
import { requireAuth } from "../middleware/auth";
import {
  loadTripFull,
  serializeTripMeta,
  serializeTripFull,
} from "../services/serialize";
import { parseStrArray, toStrArray } from "../lib/util";
import type { Trip } from "@prisma/client";

const router = Router();

const tripMetaSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  summary: z.string().max(1200).optional().nullable(),
  destinations: z.array(z.string().min(1).max(80)).max(6).optional(),
  interests: z.array(z.string().min(1).max(40)).max(12).optional(),
  travelers: z.number().int().min(1).max(50).optional().nullable(),
  budget: z.string().max(120).optional().nullable(),
  pace: z.string().max(40).optional().nullable(),
  status: z.enum(["PLANNING", "SAVED", "EXPERT_REQUESTED"]).optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  coverImage: z.string().max(500).optional().nullable(),
});

function canEdit(trip: Trip, reqUserId: string | null | undefined): boolean {
  // Samples are read-only; trips owned by nobody are editable by anyone
  // (used for the anonymous plan → save flow).
  if (trip.isSample) return false;
  if (!trip.userId) return true;
  return !!reqUserId && trip.userId === reqUserId;
}

// --- Sample trips for the landing page (public) ---
router.get("/samples", asyncHandler(async (_req, res) => {
  const trips = await prisma.trip.findMany({
    where: { isSample: true },
    orderBy: { createdAt: "asc" },
    include: {
      days: {
        orderBy: { dayNumber: "asc" },
        include: { items: { orderBy: { order: "asc" } } },
      },
    },
  });
  res.json({ trips: trips.map((t) => serializeTripFull(t as any)) });
}));

// --- My trips (auth) ---
router.get("/", requireAuth, asyncHandler(async (req, res) => {
  const trips = await prisma.trip.findMany({
    where: { userId: req.user!.id },
    orderBy: { updatedAt: "desc" },
    include: { days: { select: { id: true } }, messages: { select: { id: true } } },
  });
  res.json({
    trips: trips.map((t) => ({
      ...serializeTripMeta(t, { dayCount: t.days.length }),
      messageCount: t.messages.length,
    })),
  });
}));

// --- Create an empty trip shell (auth) ---
router.post("/", requireAuth, asyncHandler(async (req, res) => {
  const parsed = tripMetaSchema.partial().safeParse(req.body ?? {});
  if (!parsed.success) throw new HttpError(400, "Invalid trip payload.");
  const b = parsed.data;
  const trip = await prisma.trip.create({
    data: {
      userId: req.user!.id,
      title: b.title || "Untitled trip",
      summary: b.summary ?? null,
      destinationsRaw: toStrArray(b.destinations ?? []),
      interestsRaw: toStrArray(b.interests ?? []),
      travelers: b.travelers ?? null,
      budget: b.budget ?? null,
      pace: b.pace ?? null,
      status: b.status || "PLANNING",
      currency: "USD",
      startDate: b.startDate ? new Date(b.startDate) : null,
      endDate: b.endDate ? new Date(b.endDate) : null,
    },
  });
  res.status(201).json({ trip: serializeTripMeta(trip) });
}));

// --- Trip detail (public for samples & shared links) ---
router.get("/:id", asyncHandler(async (req, res) => {
  const trip = await loadTripFull(req.params.id);
  if (!trip) throw new HttpError(404, "Trip not found.");

  const token = typeof req.query.token === "string" ? req.query.token : null;
  const publicOk = trip.isSample || (trip.shareToken && trip.shareToken === token);
  const ownerOk = !!req.user && trip.userId === req.user.id;
  const nobodyOk = !trip.isSample && !trip.userId; // anonymous planning session

  if (!publicOk && !ownerOk && !nobodyOk) {
    throw new HttpError(404, "Trip not found.");
  }
  res.json({ trip: serializeTripFull(trip as any) });
}));

// --- Update metadata (owner or anonymous-own) ---
router.put("/:id", asyncHandler(async (req, res) => {
  const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
  if (!trip) throw new HttpError(404, "Trip not found.");
  if (!canEdit(trip, req.user?.id)) throw new HttpError(403, "You can't edit this trip.");

  const parsed = tripMetaSchema.partial().safeParse(req.body ?? {});
  if (!parsed.success) throw new HttpError(400, "Invalid trip payload.");
  const b = parsed.data;

  const updated = await prisma.trip.update({
    where: { id: trip.id },
    data: {
      ...(b.title !== undefined ? { title: b.title } : {}),
      ...(b.summary !== undefined ? { summary: b.summary } : {}),
      ...(b.destinations !== undefined
        ? { destinationsRaw: toStrArray(b.destinations) }
        : {}),
      ...(b.interests !== undefined ? { interestsRaw: toStrArray(b.interests) } : {}),
      ...(b.travelers !== undefined ? { travelers: b.travelers } : {}),
      ...(b.budget !== undefined ? { budget: b.budget } : {}),
      ...(b.pace !== undefined ? { pace: b.pace } : {}),
      ...(b.status !== undefined ? { status: b.status } : {}),
      ...(b.startDate !== undefined
        ? { startDate: b.startDate ? new Date(b.startDate) : null }
        : {}),
      ...(b.endDate !== undefined ? { endDate: b.endDate ? new Date(b.endDate) : null } : {}),
      ...(b.coverImage !== undefined ? { coverImage: b.coverImage } : {}),
    },
    include: { days: { include: { items: { orderBy: { order: "asc" } } } } },
  });
  res.json({ trip: serializeTripFull(updated as any) });
}));

// --- Save/claim an anonymous or sample trip into the account ---
router.post("/:id/claim", requireAuth, asyncHandler(async (req, res) => {
  const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
  if (!trip) throw new HttpError(404, "Trip not found.");
  const full = await loadTripFull(trip.id);
  if (!full) throw new HttpError(404, "Trip not found.");
  if (trip.userId && trip.userId !== req.user!.id) {
    throw new HttpError(403, "That trip belongs to another account.");
  }
  const updated = await prisma.trip.update({
    where: { id: trip.id },
    data: { userId: req.user!.id, isSample: false },
  });
  res.json({ trip: serializeTripFull({ ...updated, days: full.days } as any) });
}));

// --- Create/read a shareable link ---
router.post("/:id/share", asyncHandler(async (req, res) => {
  const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
  if (!trip) throw new HttpError(404, "Trip not found.");
  if (!canEdit(trip, req.user?.id)) throw new HttpError(403, "Can't share this trip.");
  const token = trip.shareToken || crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  const updated = await prisma.trip.update({
    where: { id: trip.id },
    data: { shareToken: trip.shareToken || token },
  });
  res.json({ shareToken: updated.shareToken, public: !!updated.shareToken });
}));

router.delete("/:id", requireAuth, asyncHandler(async (req, res) => {
  const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
  if (!trip) throw new HttpError(404, "Trip not found.");
  if (!canEdit(trip, req.user?.id)) throw new HttpError(403, "Can't delete this trip.");
  await prisma.trip.delete({ where: { id: trip.id } });
  res.json({ ok: true });
}));

export default router;
